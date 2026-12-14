"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/types/auth";

async function requireCentralAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Authentication required.");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, is_active, full_name")
    .eq("id", user.id)
    .single();

  if (!profile?.is_active || profile.role !== "administrator") {
    throw new Error("Access denied: Central Administrator privileges required.");
  }

  return profile;
}

export interface CreateBranchStaffInput {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  role: Extract<UserRole, "pastor" | "secretary">;
  churchId: string;
}

export async function createBranchStaffAction(input: CreateBranchStaffInput) {
  try {
    const admin = await requireCentralAdmin();
    const supabaseAdmin = createAdminClient();

    const fullName = input.fullName.trim();
    const email = input.email.trim().toLowerCase();
    const phone = input.phone?.trim() || null;

    if (!fullName || !email || !input.password || input.password.length < 8) {
      return {
        success: false,
        error: "Full name, valid email, and a password of at least 8 characters are required.",
      };
    }

    if (input.role !== "pastor" && input.role !== "secretary") {
      return {
        success: false,
        error: "Branch staff must be assigned either the Pastor or Secretary role.",
      };
    }

    // Verify target branch exists
    const { data: church, error: churchError } = await supabaseAdmin
      .from("churches")
      .select("id, name, branch_name")
      .eq("id", input.churchId)
      .single();

    if (churchError || !church) {
      return { success: false, error: "Selected church branch does not exist." };
    }

    // Create auth account without touching the Admin's session
    const { data: createdAuth, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password: input.password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          role: input.role,
          church_id: church.id,
        },
      });

    if (authError || !createdAuth.user) {
      return {
        success: false,
        error: authError?.message ?? "Failed to create authentication account.",
      };
    }

    // Upsert profile bound strictly to the assigned church_id
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .upsert(
        {
          id: createdAuth.user.id,
          church_id: church.id,
          email,
          full_name: fullName,
          phone,
          role: input.role,
          is_active: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

    if (profileError) {
      // Roll back auth user so no orphaned account remains
      await supabaseAdmin.auth.admin.deleteUser(createdAuth.user.id);
      return { success: false, error: profileError.message };
    }

    // Audit log
    await supabaseAdmin.from("audit_logs").insert({
      church_id: church.id,
      user_id: admin.id,
      action: "create_staff",
      record_type: "profile",
      record_id: createdAuth.user.id,
      details: {
        staff_name: fullName,
        staff_email: email,
        assigned_role: input.role,
        branch_name: church.branch_name || church.name,
      },
    });

    revalidatePath("/users");
    revalidatePath("/branches");
    return { success: true, userId: createdAuth.user.id };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unexpected error creating staff.",
    };
  }
}

export async function updateStaffAssignmentAction(input: {
  profileId: string;
  role: Extract<UserRole, "pastor" | "secretary">;
  churchId: string;
  isActive: boolean;
}) {
  try {
    const admin = await requireCentralAdmin();
    const supabaseAdmin = createAdminClient();

    if (input.profileId === admin.id) {
      return {
        success: false,
        error: "You cannot reassign or deactivate your own Central Administrator account.",
      };
    }

    const { data: targetProfile } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name, role, church_id, is_active")
      .eq("id", input.profileId)
      .single();

    if (!targetProfile) {
      return { success: false, error: "User profile not found." };
    }

    if (targetProfile.role === "administrator") {
      return {
        success: false,
        error: "Central Administrator accounts cannot be converted to branch staff here.",
      };
    }

    const { data: church } = await supabaseAdmin
      .from("churches")
      .select("id, name, branch_name")
      .eq("id", input.churchId)
      .single();

    if (!church) {
      return { success: false, error: "Target church branch does not exist." };
    }

    const { error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({
        role: input.role,
        church_id: church.id,
        is_active: input.isActive,
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.profileId);

    if (updateError) {
      return { success: false, error: updateError.message };
    }

    await supabaseAdmin.from("audit_logs").insert({
      church_id: church.id,
      user_id: admin.id,
      action: "update_staff_assignment",
      record_type: "profile",
      record_id: input.profileId,
      details: {
        staff_name: targetProfile.full_name,
        previous_church_id: targetProfile.church_id,
        new_church_id: church.id,
        previous_role: targetProfile.role,
        new_role: input.role,
        is_active: input.isActive,
      },
    });

    revalidatePath("/users");
    revalidatePath("/branches");
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update staff assignment.",
    };
  }
}