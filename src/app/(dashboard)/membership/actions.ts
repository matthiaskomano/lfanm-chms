"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";
import type { MembershipStatus } from "@/types/membership";

const memberSchema = z.object({
  first_name: z.string().trim().min(1, "First name is required."),
  middle_name: z.string().trim().optional(),
  last_name: z.string().trim().min(1, "Last name is required."),
  gender: z.enum(["Male", "Female"]),
  date_of_birth: z.string().optional(),
  phone: z.string().trim().optional(),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .or(z.literal(""))
    .optional(),
  residential_address: z.string().trim().optional(),
  country: z.string().trim().default("Liberia"),
  occupation: z.string().trim().optional(),
  marital_status: z.string().trim().optional(),
  emergency_contact: z.string().trim().optional(),
  date_joined: z.string().optional(),
  status: z
    .enum(["active", "inactive", "transferred", "deceased", "archived"])
    .default("active"),
  notes: z.string().trim().optional(),
});

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

async function uploadMemberPhoto(
  churchId: string,
  memberId: string,
  file: File
): Promise<{ path?: string; error?: string }> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return { error: "Photo must be a JPG, PNG, or WebP image." };
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return { error: "Photo must be smaller than 5 MB." };
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${churchId}/${memberId}-${Date.now()}.${ext}`;
  const supabase = await createClient();

  const arrayBuffer = await file.arrayBuffer();
  const { error } = await supabase.storage
    .from("member-photos")
    .upload(path, arrayBuffer, {
      contentType: file.type,
      upsert: true,
    });

  if (error) {
    return { error: `Photo upload failed: ${error.message}` };
  }

  return { path };
}

function parseMemberFormData(formData: FormData) {
  return memberSchema.safeParse({
    first_name: formData.get("first_name"),
    middle_name: formData.get("middle_name") || "",
    last_name: formData.get("last_name"),
    gender: formData.get("gender"),
    date_of_birth: formData.get("date_of_birth") || "",
    phone: formData.get("phone") || "",
    email: formData.get("email") || "",
    residential_address: formData.get("residential_address") || "",
    country: formData.get("country") || "Liberia",
    occupation: formData.get("occupation") || "",
    marital_status: formData.get("marital_status") || "",
    emergency_contact: formData.get("emergency_contact") || "",
    date_joined: formData.get("date_joined") || "",
    status: formData.get("status") || "active",
    notes: formData.get("notes") || "",
  });
}

export async function createMemberAction(formData: FormData) {
  const profile = await requireRole(["administrator", "secretary"]);
  const parsed = parseMemberFormData(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const d = parsed.data;

  const { data: inserted, error } = await supabase
    .from("members")
    .insert({
      church_id: profile.church_id,
      member_code: "",
      first_name: d.first_name,
      middle_name: d.middle_name || null,
      last_name: d.last_name,
      gender: d.gender,
      date_of_birth: d.date_of_birth || null,
      phone: d.phone || null,
      email: d.email || null,
      residential_address: d.residential_address || null,
      country: d.country || "Liberia",
      occupation: d.occupation || null,
      marital_status: d.marital_status || null,
      emergency_contact: d.emergency_contact || null,
      date_joined: d.date_joined || new Date().toISOString().slice(0, 10),
      status: d.status,
      notes: d.notes || null,
      created_by: profile.id,
    })
    .select("id, member_code")
    .single();

  if (error || !inserted) {
    return { error: error?.message ?? "Could not register member." };
  }

  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    const uploaded = await uploadMemberPhoto(profile.church_id, inserted.id, photo);
    if (uploaded.error) {
      return { error: uploaded.error };
    }
    await supabase
      .from("members")
      .update({ photo_url: uploaded.path })
      .eq("id", inserted.id)
      .eq("church_id", profile.church_id);
  }

  await supabase.from("membership_history").insert({
    church_id: profile.church_id,
    member_id: inserted.id,
    event_type: "REGISTERED",
    description: `Registered as ${d.status} member (${inserted.member_code}).`,
    recorded_by: profile.id,
  });

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "MEMBER_REGISTERED",
    recordType: "members",
    recordId: inserted.id,
    details: {
      member_code: inserted.member_code,
      name: `${d.first_name} ${d.last_name}`,
    },
  });

  revalidatePath("/membership");
  revalidatePath("/dashboard");
  return {
    success: `Member ${d.first_name} ${d.last_name} (${inserted.member_code}) registered.`,
  };
}

export async function updateMemberAction(memberId: string, formData: FormData) {
  const profile = await requireRole(["administrator", "secretary"]);
  const parsed = parseMemberFormData(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const d = parsed.data;

  const { data: existing } = await supabase
    .from("members")
    .select("status, photo_url")
    .eq("id", memberId)
    .eq("church_id", profile.church_id)
    .single();

  let photoPath = existing?.photo_url ?? null;
  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    const uploaded = await uploadMemberPhoto(profile.church_id, memberId, photo);
    if (uploaded.error) {
      return { error: uploaded.error };
    }
    photoPath = uploaded.path ?? photoPath;
  }

  const { error } = await supabase
    .from("members")
    .update({
      first_name: d.first_name,
      middle_name: d.middle_name || null,
      last_name: d.last_name,
      gender: d.gender,
      date_of_birth: d.date_of_birth || null,
      phone: d.phone || null,
      email: d.email || null,
      residential_address: d.residential_address || null,
      country: d.country || "Liberia",
      occupation: d.occupation || null,
      marital_status: d.marital_status || null,
      emergency_contact: d.emergency_contact || null,
      date_joined: d.date_joined || null,
      status: d.status,
      notes: d.notes || null,
      photo_url: photoPath,
      updated_at: new Date().toISOString(),
    })
    .eq("id", memberId)
    .eq("church_id", profile.church_id);

  if (error) {
    return { error: error.message };
  }

  const statusChanged = existing && existing.status !== d.status;
  await supabase.from("membership_history").insert({
    church_id: profile.church_id,
    member_id: memberId,
    event_type: statusChanged ? "STATUS_CHANGED" : "PROFILE_UPDATED",
    description: statusChanged
      ? `Status changed from ${existing.status} to ${d.status}.`
      : "Member profile details updated.",
    recorded_by: profile.id,
  });

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "MEMBER_UPDATED",
    recordType: "members",
    recordId: memberId,
    details: { name: `${d.first_name} ${d.last_name}`, status: d.status },
  });

  revalidatePath("/membership");
  revalidatePath(`/membership/${memberId}`);
  revalidatePath("/dashboard");
  return { success: "Member information updated." };
}

export async function updateMemberStatusAction(
  memberId: string,
  nextStatus: MembershipStatus
) {
  const profile = await requireRole(["administrator", "secretary"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("members")
    .update({ status: nextStatus, updated_at: new Date().toISOString() })
    .eq("id", memberId)
    .eq("church_id", profile.church_id);

  if (error) {
    return { error: error.message };
  }

  await supabase.from("membership_history").insert({
    church_id: profile.church_id,
    member_id: memberId,
    event_type: nextStatus === "archived" ? "ARCHIVED" : "STATUS_CHANGED",
    description: `Membership status set to ${nextStatus}.`,
    recorded_by: profile.id,
  });

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: nextStatus === "archived" ? "MEMBER_ARCHIVED" : "MEMBER_STATUS_UPDATED",
    recordType: "members",
    recordId: memberId,
    details: { status: nextStatus },
  });

  revalidatePath("/membership");
  revalidatePath(`/membership/${memberId}`);
  revalidatePath("/dashboard");
  return {
    success:
      nextStatus === "archived"
        ? "Member archived."
        : `Member status updated to ${nextStatus}.`,
  };
}

const milestoneSchema = z.object({
  member_id: z.string().uuid(),
  person_name: z.string().min(2),
  record_type: z.enum(["baptism", "dedication", "rededication"]),
  record_date: z.string().min(1, "Date is required."),
  minister_responsible: z.string().trim().optional(),
  description: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export async function recordMemberMilestoneAction(input: {
  member_id: string;
  person_name: string;
  record_type: "baptism" | "dedication" | "rededication";
  record_date: string;
  minister_responsible?: string;
  description?: string;
  notes?: string;
}) {
  const profile = await requireRole(["administrator", "secretary"]);
  const parsed = milestoneSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const d = parsed.data;

  const { data: inserted, error } = await supabase
    .from("pastoral_records")
    .insert({
      church_id: profile.church_id,
      member_id: d.member_id,
      person_name: d.person_name,
      record_type: d.record_type,
      record_date: d.record_date,
      minister_responsible: d.minister_responsible || null,
      description: d.description || null,
      notes: d.notes || null,
      created_by: profile.id,
    })
    .select("id")
    .single();

  if (error) {
    return { error: error.message };
  }

  const labelMap = {
    baptism: "Baptism",
    dedication: "Dedication",
    rededication: "Rededication",
  };

  await supabase.from("membership_history").insert({
    church_id: profile.church_id,
    member_id: d.member_id,
    event_type: d.record_type.toUpperCase(),
    description: `${labelMap[d.record_type]} recorded on ${d.record_date}${
      d.minister_responsible ? ` by ${d.minister_responsible}` : ""
    }.`,
    recorded_by: profile.id,
  });

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: `MEMBER_${d.record_type.toUpperCase()}_RECORDED`,
    recordType: "pastoral_records",
    recordId: inserted?.id,
    details: { member_id: d.member_id, record_date: d.record_date },
  });

  revalidatePath(`/membership/${d.member_id}`);
  return { success: `${labelMap[d.record_type]} record saved.` };
}