"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAudit } from "@/lib/audit";
import type { UserRole } from "@/types/auth";

const inviteSchema = z.object({
  full_name: z.string().min(2, "Full name is required."),
  email: z.string().email("Enter a valid email address."),
  phone: z.string().optional(),
  role: z.enum(["administrator", "pastor", "secretary"]),
});

export async function inviteUserAction(input: {
  full_name: string;
  email: string;
  phone?: string;
  role: UserRole;
}) {
  const adminProfile = await requireRole(["administrator"]);
  const parsed = inviteSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const adminClient = createAdminClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  // 1. Send Supabase Auth invitation email
  const { data: inviteData, error: inviteError } =
    await adminClient.auth.admin.inviteUserByEmail(parsed.data.email, {
      redirectTo: `${appUrl}/auth/callback?next=/reset-password`,
      data: {
        full_name: parsed.data.full_name,
        role: parsed.data.role,
      },
    });

  if (inviteError || !inviteData.user) {
    return { error: inviteError?.message ?? "Failed to invite user." };
  }

  // 2. Create matching profile row in public.profiles
  const { error: profileError } = await adminClient.from("profiles").insert({
    id: inviteData.user.id,
    church_id: adminProfile.church_id,
    email: parsed.data.email,
    full_name: parsed.data.full_name,
    phone: parsed.data.phone || null,
    role: parsed.data.role,
    is_active: true,
  });

  if (profileError) {
    return { error: `Auth user created, but profile failed: ${profileError.message}` };
  }

  await logAudit({
    churchId: adminProfile.church_id,
    userId: adminProfile.id,
    action: "USER_INVITED",
    recordType: "profiles",
    recordId: inviteData.user.id,
    details: { email: parsed.data.email, role: parsed.data.role },
  });

  revalidatePath("/users");
  return { success: `Invitation sent to ${parsed.data.email}.` };
}

export async function updateUserRoleAction(targetUserId: string, newRole: UserRole) {
  const adminProfile = await requireRole(["administrator"]);

  if (targetUserId === adminProfile.id) {
    return { error: "You cannot change your own Administrator role." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ role: newRole, updated_at: new Date().toISOString() })
    .eq("id", targetUserId)
    .eq("church_id", adminProfile.church_id);

  if (error) {
    return { error: error.message };
  }

  await logAudit({
    churchId: adminProfile.church_id,
    userId: adminProfile.id,
    action: "USER_ROLE_UPDATED",
    recordType: "profiles",
    recordId: targetUserId,
    details: { new_role: newRole },
  });

  revalidatePath("/users");
  return { success: "User role updated." };
}

export async function toggleUserStatusAction(targetUserId: string, isActive: boolean) {
  const adminProfile = await requireRole(["administrator"]);

  if (targetUserId === adminProfile.id) {
    return { error: "You cannot deactivate your own account." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq("id", targetUserId)
    .eq("church_id", adminProfile.church_id);

  if (error) {
    return { error: error.message };
  }

  await logAudit({
    churchId: adminProfile.church_id,
    userId: adminProfile.id,
    action: isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED",
    recordType: "profiles",
    recordId: targetUserId,
    details: { is_active: isActive },
  });

  revalidatePath("/users");
  return { success: isActive ? "Account activated." : "Account deactivated." };
}

export async function sendUserPasswordResetAction(email: string) {
  const adminProfile = await requireRole(["administrator"]);
  const supabase = await createClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${appUrl}/auth/callback?next=/reset-password`,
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