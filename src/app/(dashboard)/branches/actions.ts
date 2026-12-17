"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const BRANCH_LOGOS_BUCKET = "branch-logos";
const ALLOWED_LOGO_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/svg+xml",
];
const MAX_LOGO_BYTES = 5 * 1024 * 1024; // 5 MB

async function requireCentralAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Not authenticated.", supabase: null, userId: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "administrator") {
    return {
      error: "Only the Central Administrator can manage church branches.",
      supabase: null,
      userId: null,
    };
  }

  return { error: null, supabase, userId: user.id };
}

async function uploadBranchLogo(
  supabase: Awaited<ReturnType<typeof createClient>>,
  branchCode: string,
  file: File
): Promise<{ publicUrl?: string; error?: string }> {
  if (!ALLOWED_LOGO_TYPES.includes(file.type)) {
    return { error: "Logo must be a JPG, PNG, WebP, or SVG image." };
  }
  if (file.size > MAX_LOGO_BYTES) {
    return { error: "Logo image must be smaller than 5 MB." };
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  const safeCode =
    branchCode.toLowerCase().replace(/[^a-z0-9-]/g, "-") || "branch";
  const filePath = `${safeCode}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;

  const buffer = await file.arrayBuffer();
  const { error: uploadError } = await supabase.storage
    .from(BRANCH_LOGOS_BUCKET)
    .upload(filePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return { error: `Logo upload failed: ${uploadError.message}` };
  }

  const { data } = supabase.storage
    .from(BRANCH_LOGOS_BUCKET)
    .getPublicUrl(filePath);

  return { publicUrl: data.publicUrl };
}

export async function createBranchAction(formData: FormData) {
  const { error: authError, supabase, userId } = await requireCentralAdmin();
  if (authError || !supabase || !userId) return { error: authError };

  const name = String(formData.get("name") ?? "").trim();
  const branch_name = String(formData.get("branch_name") ?? "").trim() || null;
  const branch_code = String(formData.get("branch_code") ?? "")
    .trim()
    .toUpperCase();
  const location = String(formData.get("location") ?? "").trim() || null;
  const address = String(formData.get("address") ?? "").trim() || null;
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const website = String(formData.get("website") ?? "").trim() || null;
  const country =
    String(formData.get("country") ?? "Liberia").trim() || "Liberia";
  const pastor_name = String(formData.get("pastor_name") ?? "").trim() || null;
  const secretary_name =
    String(formData.get("secretary_name") ?? "").trim() || null;

  if (!name || !branch_code) {
    return { error: "Church name and branch code are required." };
  }

  let logo_url: string | null = null;
  const logoFile = formData.get("logo");
  if (logoFile instanceof File && logoFile.size > 0) {
    const uploaded = await uploadBranchLogo(supabase, branch_code, logoFile);
    if (uploaded.error) {
      return { error: uploaded.error };
    }
    logo_url = uploaded.publicUrl ?? null;
  }

  const { data: inserted, error } = await supabase
    .from("churches")
    .insert({
      name,
      branch_name,
      branch_code,
      location,
      address,
      phone,
      website,
      country,
      logo_url,
      pastor_name,
      secretary_name,
      status: "active",
      is_headquarters: false,
    })
    .select("id, name, branch_code")
    .single();

  if (error) {
    return { error: error.message };
  }

  await supabase.from("audit_logs").insert({
    actor_id: userId,
    church_id: inserted.id,
    action: "branch_created",
    entity_type: "churches",
    entity_id: inserted.id,
    details: { name: inserted.name, branch_code: inserted.branch_code },
  });

  revalidatePath("/branches");
  revalidatePath("/dashboard");
  return { success: `${inserted.name} registered successfully.` };
}

export async function updateBranchAction(branchId: string, formData: FormData) {
  const { error: authError, supabase, userId } = await requireCentralAdmin();
  if (authError || !supabase || !userId) return { error: authError };

  const name = String(formData.get("name") ?? "").trim();
  const branch_name = String(formData.get("branch_name") ?? "").trim() || null;
  const branch_code = String(formData.get("branch_code") ?? "")
    .trim()
    .toUpperCase();
  const location = String(formData.get("location") ?? "").trim() || null;
  const address = String(formData.get("address") ?? "").trim() || null;
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const website = String(formData.get("website") ?? "").trim() || null;
  const country =
    String(formData.get("country") ?? "Liberia").trim() || "Liberia";
  const pastor_name = String(formData.get("pastor_name") ?? "").trim() || null;
  const secretary_name =
    String(formData.get("secretary_name") ?? "").trim() || null;

  if (!name || !branch_code) {
    return { error: "Church name and branch code are required." };
  }

  let logo_url: string | null =
    String(formData.get("existing_logo_url") ?? "").trim() || null;

  const logoFile = formData.get("logo");
  if (logoFile instanceof File && logoFile.size > 0) {
    const uploaded = await uploadBranchLogo(supabase, branch_code, logoFile);
    if (uploaded.error) {
      return { error: uploaded.error };
    }
    logo_url = uploaded.publicUrl ?? logo_url;
  }

  const { error } = await supabase
    .from("churches")
    .update({
      name,
      branch_name,
      branch_code,
      location,
      address,
      phone,
      website,
      country,
      logo_url,
      pastor_name,
      secretary_name,
      updated_at: new Date().toISOString(),
    })
    .eq("id", branchId);

  if (error) {
    return { error: error.message };
  }

  await supabase.from("audit_logs").insert({
    actor_id: userId,
    church_id: branchId,
    action: "branch_updated",
    entity_type: "churches",
    entity_id: branchId,
    details: { name, branch_code },
  });

  revalidatePath("/branches");
  revalidatePath("/dashboard");
  return { success: "Branch details updated." };
}

export async function toggleBranchStatusAction(
  branchId: string,
  nextStatus: "active" | "inactive"
) {
  const { error: authError, supabase, userId } = await requireCentralAdmin();
  if (authError || !supabase || !userId) return { error: authError };

  const { data: branch } = await supabase
    .from("churches")
    .select("is_headquarters, name")
    .eq("id", branchId)
    .single();

  if (branch?.is_headquarters && nextStatus === "inactive") {
    return { error: "The Headquarters branch cannot be deactivated." };
  }

  const { error } = await supabase
    .from("churches")
    .update({ status: nextStatus, updated_at: new Date().toISOString() })
    .eq("id", branchId);

  if (error) {
    return { error: error.message };
  }

  await supabase.from("audit_logs").insert({
    actor_id: userId,
    church_id: branchId,
    action: nextStatus === "active" ? "branch_activated" : "branch_deactivated",
    entity_type: "churches",
    entity_id: branchId,
    details: { name: branch?.name, status: nextStatus },
  });

  revalidatePath("/branches");
  revalidatePath("/dashboard");
  return {
    success: `Branch ${nextStatus === "active" ? "activated" : "deactivated"}.`,
  };
}

export async function assignStaffToBranchAction(
  profileId: string,
  branchId: string
) {
  const { error: authError, supabase, userId } = await requireCentralAdmin();
  if (authError || !supabase || !userId) return { error: authError };

  const { data: targetProfile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", profileId)
    .single();

  if (!targetProfile || targetProfile.role === "administrator") {
    return {
      error: "Only Pastors and Secretaries can be assigned to a branch.",
    };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ church_id: branchId })
    .eq("id", profileId);

  if (error) {
    return { error: error.message };
  }

  await supabase.from("audit_logs").insert({
    actor_id: userId,
    church_id: branchId,
    action: "staff_assigned_to_branch",
    entity_type: "profiles",
    entity_id: profileId,
    details: { staff_name: targetProfile.full_name, role: targetProfile.role },
  });

  revalidatePath("/branches");
  revalidatePath("/users");
  return {
    success: `${targetProfile.full_name ?? "User"} assigned to branch.`,
  };
}