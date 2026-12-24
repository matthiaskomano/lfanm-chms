"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { getActiveChurchContext } from "@/lib/auth/church-context";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAudit } from "@/lib/audit";
import type { UserRole } from "@/types/auth";

const inviteSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  phone: z.string().trim().optional(),
  role: z.enum(["administrator", "pastor", "secretary"]),
  church_id: z.preprocess(
    (val) => (val === "" ? null : val),
    z.string().uuid().optional().nullable()
  ),
});

function getAppUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    const withProtocol = /^https?:\/\//i.test(configured)
      ? configured
      : `https://${configured}`;
    return withProtocol.replace(/\/+$/, "");
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) return `https://${vercelProd.replace(/\/+$/, "")}`;

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) return `https://${vercelUrl.replace(/\/+$/, "")}`;

  return "http://localhost:3000";
}

export async function inviteUserAction(input: {
  full_name: string;
  email: string;
  phone?: string;
  role: UserRole;
  church_id?: string | null;
}) {
  try {
    const adminProfile = await requireRole(["administrator"]);
    const ctx = await getActiveChurchContext();
    const parsed = inviteSchema.safeParse(input);

    if (!parsed.success) {
      return { error: parsed.error.issues[0].message };
    }

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error("[inviteUserAction] Missing SUPABASE_SERVICE_ROLE_KEY");
      return {
        error:
          "Server misconfiguration: SUPABASE_SERVICE_ROLE_KEY is missing in environment variables.",
      };
    }

    const targetChurchId =
      parsed.data.church_id ?? ctx.selectedChurchId ?? adminProfile.church_id;

    const adminClient = createAdminClient();
    const appUrl = getAppUrl();

    const { data: inviteData, error: inviteError } =
      await adminClient.auth.admin.inviteUserByEmail(parsed.data.email, {
        redirectTo: `${appUrl}/reset-password`,
        data: {
          full_name: parsed.data.full_name,
          role: parsed.data.role,
        },
      });

    if (inviteError || !inviteData.user) {
      console.error("[inviteUserAction] Supabase invite error:", inviteError);
      return { error: inviteError?.message ?? "Failed to invite user." };
    }

    const { error: profileError } = await adminClient.from("profiles").upsert(
      {
        id: inviteData.user.id,
        church_id: targetChurchId,
        email: parsed.data.email,
        full_name: parsed.data.full_name,
        phone: parsed.data.phone || null,
        role: parsed.data.role,
        is_active: true,
      },
      { onConflict: "id" }
    );

    if (profileError) {
      console.error("[inviteUserAction] Profile upsert error:", profileError);
      return {
        error: `Auth user created, but profile failed: ${profileError.message}`,
      };
    }

    await logAudit({
      churchId: targetChurchId,
      userId: adminProfile.id,
      action: "USER_INVITED",
      recordType: "profiles",
      recordId: inviteData.user.id,
      details: { email: parsed.data.email, role: parsed.data.role },
    });

    revalidatePath("/users");
    revalidatePath("/branches");
    return { success: `Invitation sent to ${parsed.data.email}.` };
  } catch (err) {
    console.error("[inviteUserAction] Unexpected error:", err);
    return {
      error:
        err instanceof Error
          ? err.message
          : "Unexpected error while sending invitation.",
    };
  }
}

export async function updateUserRoleAction(
  targetUserId: string,
  newRole: UserRole
) {
  const adminProfile = await requireRole(["administrator"]);

  if (targetUserId === adminProfile.id) {
    return { error: "You cannot change your own Administrator role." };
  }

  const supabase = await createClient();
  const { data: updated, error } = await supabase
    .from("profiles")
    .update({ role: newRole, updated_at: new Date().toISOString() })
    .eq("id", targetUserId)
    .select("church_id")
    .single();

  if (error) {
    return { error: error.message };
  }

  await logAudit({
    churchId: updated?.church_id ?? adminProfile.church_id,
    userId: adminProfile.id,
    action: "USER_ROLE_UPDATED",
    recordType: "profiles",
    recordId: targetUserId,
    details: { new_role: newRole },
  });

  revalidatePath("/users");
  revalidatePath("/branches");
  return { success: "User role updated." };
}

export async function toggleUserStatusAction(
  targetUserId: string,
  isActive: boolean
) {
  const adminProfile = await requireRole(["administrator"]);

  if (targetUserId === adminProfile.id) {
    return { error: "You cannot deactivate your own account." };
  }

  const supabase = await createClient();
  const { data: updated, error } = await supabase
    .from("profiles")
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq("id", targetUserId)
    .select("church_id")
    .single();

  if (error) {
    return { error: error.message };
  }

  await logAudit({
    churchId: updated?.church_id ?? adminProfile.church_id,
    userId: adminProfile.id,
    action: isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED",
    recordType: "profiles",
    recordId: targetUserId,
    details: { is_active: isActive },
  });

  revalidatePath("/users");
  return { success: isActive ? "Account activated." : "Account deactivated." };
}

export async function deleteUserAction(targetUserId: string) {
  try {
    const adminProfile = await requireRole(["administrator"]);

    if (targetUserId === adminProfile.id) {
      return { error: "You cannot delete your own Administrator account." };
    }

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error("[deleteUserAction] Missing SUPABASE_SERVICE_ROLE_KEY");
      return {
        error:
          "Server misconfiguration: SUPABASE_SERVICE_ROLE_KEY is missing in environment variables.",
      };
    }

    const adminClient = createAdminClient();

    // Fetch profile details first for audit logging
    const { data: targetProfile } = await adminClient
      .from("profiles")
      .select("church_id, email, full_name, role")
      .eq("id", targetUserId)
      .maybeSingle();

    // 1. Delete from public.profiles first (catches any foreign-key references cleanly)
    const { error: profileDeleteError } = await adminClient
      .from("profiles")
      .delete()
      .eq("id", targetUserId);

    if (profileDeleteError) {
      console.error(
        "[deleteUserAction] Profile delete error:",
        profileDeleteError
      );
      return {
        error: `Cannot delete user profile: ${profileDeleteError.message}`,
      };
    }

    // 2. Permanently delete from Supabase Auth
    const { error: authDeleteError } =
      await adminClient.auth.admin.deleteUser(targetUserId);

    if (authDeleteError) {
      console.error("[deleteUserAction] Auth delete error:", authDeleteError);
      return {
        error: `Profile removed, but Auth deletion failed: ${authDeleteError.message}`,
      };
    }

    await logAudit({
      churchId: targetProfile?.church_id ?? adminProfile.church_id,
      userId: adminProfile.id,
      action: "USER_DELETED",
      recordType: "profiles",
      recordId: targetUserId,
      details: {
        email: targetProfile?.email ?? null,
        full_name: targetProfile?.full_name ?? null,
        role: targetProfile?.role ?? null,
      },
    });

    revalidatePath("/users");
    revalidatePath("/branches");
    return {
      success: `${targetProfile?.full_name ?? "User"} has been permanently deleted.`,
    };
  } catch (err) {
    console.error("[deleteUserAction] Unexpected error:", err);
    return {
      error:
        err instanceof Error
          ? err.message
          : "Unexpected error while deleting user.",
    };
  }
}

export async function sendUserPasswordResetAction(email: string) {
  const adminProfile = await requireRole(["administrator"]);
  const supabase = await createClient();
  const appUrl = getAppUrl();

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${appUrl}/reset-password`,
  });

  if (error) {
    return { error: error.message };
  }

  await logAudit({
    churchId: adminProfile.church_id,
    userId: adminProfile.id,
    action: "PASSWORD_RESET_SENT",
    recordType: "profiles",
    details: { email },
  });

  return { success: `Password reset email sent to ${email}.` };
}