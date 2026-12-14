"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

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
    throw new Error("Access denied: Central Administrator role required.");
  }

  return profile;
}

export interface SaveBranchInput {
  id?: string;
  name: string;
  branchName: string;
  branchCode: string;
  location: string;
  address?: string;
  phone?: string;
  email?: string;
  country?: string;
  pastorName?: string;
  secretaryName?: string;
}

export async function createBranchAction(input: SaveBranchInput) {
  try {
    const admin = await requireCentralAdmin();
    const supabaseAdmin = createAdminClient();

    const name = input.name.trim();
    const branchName = input.branchName.trim();
    const branchCode = input.branchCode.trim().toUpperCase();
    const location = input.location.trim();

    if (!name || !branchName || !branchCode || !location) {
      return {
        success: false,
        error:
          "Ministry name, branch name, branch code, and location are required.",
      };
    }

    const { data: created, error } = await supabaseAdmin
      .from("churches")
      .insert({
        name,
        branch_name: branchName,
        branch_code: branchCode,
        location,
        address: input.address?.trim() || location,
        phone: input.phone?.trim() || null,
        email: input.email?.trim().toLowerCase() || null,
        country: input.country?.trim() || "Liberia",
        pastor_name: input.pastorName?.trim() || null,
        secretary_name: input.secretaryName?.trim() || null,
        status: "active",
        is_headquarters: false,
        updated_at: new Date().toISOString(),
      })
      .select("id, name, branch_name, branch_code")
      .single();

    if (error) {
      if (error.code === "23505") {
        return {
          success: false,
          error: `Branch code "${branchCode}" is already in use. Choose a unique code.`,
        };
      }
      return { success: false, error: error.message };
    }

    await supabaseAdmin.from("audit_logs").insert({
      church_id: created.id,
      user_id: admin.id,
      action: "create_branch",
      record_type: "church_branch",
      record_id: created.id,
      details: {
        branch_name: created.branch_name,
        branch_code: created.branch_code,
        location,
      },
    });

    revalidatePath("/branches");
    revalidatePath("/dashboard");
    revalidatePath("/", "layout");
    return { success: true, branchId: created.id };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create branch.",
    };
  }
}

export async function updateBranchAction(input: SaveBranchInput) {
  try {
    const admin = await requireCentralAdmin();
    const supabaseAdmin = createAdminClient();

    if (!input.id) {
      return { success: false, error: "Branch ID is required." };
    }

    const name = input.name.trim();
    const branchName = input.branchName.trim();
    const branchCode = input.branchCode.trim().toUpperCase();
    const location = input.location.trim();

    if (!name || !branchName || !branchCode || !location) {
      return {
        success: false,
        error:
          "Ministry name, branch name, branch code, and location are required.",
      };
    }

    const { error } = await supabaseAdmin
      .from("churches")
      .update({
        name,
        branch_name: branchName,
        branch_code: branchCode,
        location,
        address: input.address?.trim() || location,
        phone: input.phone?.trim() || null,
        email: input.email?.trim().toLowerCase() || null,
        country: input.country?.trim() || "Liberia",
        pastor_name: input.pastorName?.trim() || null,
        secretary_name: input.secretaryName?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.id);

    if (error) {
      if (error.code === "23505") {
        return {
          success: false,
          error: `Branch code "${branchCode}" is already assigned to another branch.`,
        };
      }
      return { success: false, error: error.message };
    }

    await supabaseAdmin.from("audit_logs").insert({
      church_id: input.id,
      user_id: admin.id,
      action: "update_branch",
      record_type: "church_branch",
      record_id: input.id,
      details: {
        branch_name: branchName,
        branch_code: branchCode,
        location,
      },
    });

    revalidatePath("/branches");
    revalidatePath("/dashboard");
    revalidatePath("/", "layout");
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update branch.",
    };
  }
}

export async function toggleBranchStatusAction(
  branchId: string,
  nextStatus: "active" | "inactive"
) {
  try {
    const admin = await requireCentralAdmin();
    const supabaseAdmin = createAdminClient();

    const { data: branch, error: fetchError } = await supabaseAdmin
      .from("churches")
      .select("id, branch_name, name, is_headquarters")
      .eq("id", branchId)
      .single();

    if (fetchError || !branch) {
      return { success: false, error: "Branch not found." };
    }

    if (branch.is_headquarters && nextStatus === "inactive") {
      return {
        success: false,
        error: "The Headquarters branch cannot be deactivated.",
      };
    }

    const { error } = await supabaseAdmin
      .from("churches")
      .update({
        status: nextStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", branchId);

    if (error) {
      return { success: false, error: error.message };
    }

    await supabaseAdmin.from("audit_logs").insert({
      church_id: branchId,
      user_id: admin.id,
      action:
        nextStatus === "active" ? "activate_branch" : "deactivate_branch",
      record_type: "church_branch",
      record_id: branchId,
      details: {
        branch_name: branch.branch_name || branch.name,
        status: nextStatus,
      },
    });

    revalidatePath("/branches");
    revalidatePath("/dashboard");
    revalidatePath("/", "layout");
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Failed to update branch status.",
    };
  }
}

export async function uploadBranchLogoAction(formData: FormData) {
  try {
    const admin = await requireCentralAdmin();
    const supabaseAdmin = createAdminClient();

    const branchId = String(formData.get("branchId") ?? "").trim();
    const file = formData.get("file");

    if (!branchId || !(file instanceof File) || file.size === 0) {
      return { success: false, error: "Select a valid image file to upload." };
    }

    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      return {
        success: false,
        error: "Logo must be a PNG, JPG, or WebP image.",
      };
    }

    if (file.size > 2 * 1024 * 1024) {
      return {
        success: false,
        error: "Logo file size must be 2 MB or less.",
      };
    }

    const ext =
      file.type === "image/png"
        ? "png"
        : file.type === "image/webp"
          ? "webp"
          : "jpg";
    const storagePath = `branch-logos/${branchId}-${Date.now()}.${ext}`;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { error: uploadError } = await supabaseAdmin.storage
      .from("church-assets")
      .upload(storagePath, buffer, {
        contentType: file.type,
        upsert: true,
      });

    if (uploadError) {
      return { success: false, error: uploadError.message };
    }

    const { data: publicUrlData } = supabaseAdmin.storage
      .from("church-assets")
      .getPublicUrl(storagePath);

    const logoUrl = publicUrlData.publicUrl;

    const { error: updateError } = await supabaseAdmin
      .from("churches")
      .update({
        logo_url: logoUrl,
        updated_at: new Date().toISOString(),
      })
      .eq("id", branchId);

    if (updateError) {
      return { success: false, error: updateError.message };
    }

    await supabaseAdmin.from("audit_logs").insert({
      church_id: branchId,
      user_id: admin.id,
      action: "update_branch_logo",
      record_type: "church_branch",
      record_id: branchId,
      details: { logo_url: logoUrl },
    });

    revalidatePath("/branches");
    revalidatePath("/dashboard");
    revalidatePath("/", "layout");
    return { success: true, logoUrl };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to upload logo.",
    };
  }
}