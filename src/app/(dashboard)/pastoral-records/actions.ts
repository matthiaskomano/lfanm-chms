"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";

const pastoralSchema = z.object({
  record_type: z.enum([
    "baptism",
    "dedication",
    "salvation",
    "rededication",
    "new_convert",
    "followup",
  ]),
  person_name: z.string().trim().min(2, "Person's name is required."),
  member_id: z.string().uuid().nullable().optional(),
  record_date: z.string().min(1, "Record date is required."),
  minister_responsible: z.string().trim().optional(),
  description: z.string().trim().optional(),
  notes: z.string().trim().optional(),
  followup_status: z.enum(["pending", "in_progress", "completed"]).default("completed"),
});

export type PastoralRecordInput = z.input<typeof pastoralSchema>;

export async function createPastoralRecordAction(input: PastoralRecordInput) {
  const profile = await requireRole(["administrator", "secretary"]);
  const parsed = pastoralSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const d = parsed.data;
  const supabase = await createClient();

  const { data: inserted, error } = await supabase
    .from("pastoral_records")
    .insert({
      church_id: profile.church_id,
      record_type: d.record_type,
      person_name: d.person_name,
      member_id: d.member_id || null,
      record_date: d.record_date,
      minister_responsible: d.minister_responsible || null,
      description: d.description || null,
      notes: d.notes || null,
      followup_status: d.followup_status,
      created_by: profile.id,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { error: error?.message ?? "Failed to save pastoral record." };
  }

  // Also log to membership_history if linked to a church member
  if (d.member_id) {
    await supabase.from("membership_history").insert({
      church_id: profile.church_id,
      member_id: d.member_id,
      event_type: d.record_type.toUpperCase(),
      description: `Pastoral record (${d.record_type.replace("_", " ")}) logged on ${d.record_date}.`,
      recorded_by: profile.id,
    });
  }

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "PASTORAL_RECORD_CREATED",
    recordType: "pastoral_records",
    recordId: inserted.id,
    details: {
      record_type: d.record_type,
      person_name: d.person_name,
      record_date: d.record_date,
    },
  });

  revalidatePath("/pastoral-records");
  if (d.member_id) revalidatePath(`/membership/${d.member_id}`);
  return { success: "Pastoral record saved." };
}

export async function updatePastoralRecordAction(
  recordId: string,
  input: PastoralRecordInput
) {
  const profile = await requireRole(["administrator", "secretary"]);
  const parsed = pastoralSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const d = parsed.data;
  const supabase = await createClient();

  const { error } = await supabase
    .from("pastoral_records")
    .update({
      record_type: d.record_type,
      person_name: d.person_name,
      member_id: d.member_id || null,
      record_date: d.record_date,
      minister_responsible: d.minister_responsible || null,
      description: d.description || null,
      notes: d.notes || null,
      followup_status: d.followup_status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", recordId)
    .eq("church_id", profile.church_id);

  if (error) {
    return { error: error.message };
  }

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "PASTORAL_RECORD_UPDATED",
    recordType: "pastoral_records",
    recordId,
    details: { record_type: d.record_type, person_name: d.person_name },
  });

  revalidatePath("/pastoral-records");
  return { success: "Pastoral record updated." };
}