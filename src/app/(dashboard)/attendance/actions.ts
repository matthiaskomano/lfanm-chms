"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";
import type { VisitorFollowUpStatus } from "@/types/attendance";

const attendanceSchema = z.object({
  service_date: z.string().min(1, "Service date is required."),
  service_name: z.string().trim().min(2, "Service name is required."),
  men: z.coerce.number().int().min(0, "Must be 0 or greater."),
  women: z.coerce.number().int().min(0, "Must be 0 or greater."),
  boys: z.coerce.number().int().min(0, "Must be 0 or greater."),
  girls: z.coerce.number().int().min(0, "Must be 0 or greater."),
  first_time_worshippers: z.coerce.number().int().min(0, "Must be 0 or greater."),
  married_couples: z.coerce.number().int().min(0, "Must be 0 or greater."),
  notes: z.string().trim().optional(),
});

export type AttendanceInput = z.input<typeof attendanceSchema>;

export async function createAttendanceAction(input: AttendanceInput) {
  const profile = await requireRole(["administrator", "secretary"]);
  const parsed = attendanceSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const d = parsed.data;
  const supabase = await createClient();

  const { data: inserted, error } = await supabase
    .from("attendance_records")
    .insert({
      church_id: profile.church_id,
      service_date: d.service_date,
      service_name: d.service_name,
      men: d.men,
      women: d.women,
      boys: d.boys,
      girls: d.girls,
      first_time_worshippers: d.first_time_worshippers,
      married_couples: d.married_couples,
      notes: d.notes || null,
      recorded_by: profile.id,
    })
    .select("id, total_attendance")
    .single();

  if (error || !inserted) {
    return { error: error?.message ?? "Failed to record attendance." };
  }

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "ATTENDANCE_RECORDED",
    recordType: "attendance_records",
    recordId: inserted.id,
    details: {
      service_date: d.service_date,
      service_name: d.service_name,
      total_attendance: inserted.total_attendance,
      first_time_worshippers: d.first_time_worshippers,
      married_couples: d.married_couples,
    },
  });

  revalidatePath("/attendance");
  revalidatePath("/dashboard");
  return {
    success: `Attendance saved (Total: ${inserted.total_attendance}).`,
    id: inserted.id,
  };
}

export async function updateAttendanceAction(
  recordId: string,
  input: AttendanceInput
) {
  const profile = await requireRole(["administrator", "secretary"]);
  const parsed = attendanceSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const d = parsed.data;
  const supabase = await createClient();

  const { data: updated, error } = await supabase
    .from("attendance_records")
    .update({
      service_date: d.service_date,
      service_name: d.service_name,
      men: d.men,
      women: d.women,
      boys: d.boys,
      girls: d.girls,
      first_time_worshippers: d.first_time_worshippers,
      married_couples: d.married_couples,
      notes: d.notes || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", recordId)
    .eq("church_id", profile.church_id)
    .select("id, total_attendance")
    .single();

  if (error || !updated) {
    return { error: error?.message ?? "Failed to update attendance." };
  }

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "ATTENDANCE_UPDATED",
    recordType: "attendance_records",
    recordId,
    details: {
      service_date: d.service_date,
      total_attendance: updated.total_attendance,
    },
  });

  revalidatePath("/attendance");
  revalidatePath(`/attendance/${recordId}`);
  revalidatePath("/dashboard");
  return {
    success: `Attendance updated (Total: ${updated.total_attendance}).`,
  };
}

export async function saveMemberCheckInsAction(
  attendanceRecordId: string,
  presentMemberIds: string[]
) {
  const profile = await requireRole(["administrator", "secretary"]);
  const supabase = await createClient();

  // Clear existing entries for this service and replace with selected check-ins
  const { error: deleteError } = await supabase
    .from("attendance_entries")
    .delete()
    .eq("attendance_record_id", attendanceRecordId)
    .eq("church_id", profile.church_id);

  if (deleteError) {
    return { error: deleteError.message };
  }

  if (presentMemberIds.length > 0) {
    const rows = presentMemberIds.map((memberId) => ({
      church_id: profile.church_id,
      attendance_record_id: attendanceRecordId,
      member_id: memberId,
      present: true,
      recorded_by: profile.id,
    }));

    const { error: insertError } = await supabase
      .from("attendance_entries")
      .insert(rows);

    if (insertError) {
      return { error: insertError.message };
    }
  }

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "MEMBER_CHECKIN_SAVED",
    recordType: "attendance_entries",
    recordId: attendanceRecordId,
    details: { checked_in_count: presentMemberIds.length },
  });

  revalidatePath(`/attendance/${attendanceRecordId}`);
  return {
    success: `Saved check-in for ${presentMemberIds.length} member(s).`,
  };
}

const visitorSchema = z.object({
  attendance_record_id: z.string().uuid(),
  full_name: z.string().trim().min(2, "Visitor name is required."),
  phone: z.string().trim().optional(),
  address: z.string().trim().optional(),
  invited_by: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export async function addVisitorAction(input: {
  attendance_record_id: string;
  full_name: string;
  phone?: string;
  address?: string;
  invited_by?: string;
  notes?: string;
}) {
  const profile = await requireRole(["administrator", "secretary"]);
  const parsed = visitorSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const d = parsed.data;
  const supabase = await createClient();

  const { data: inserted, error } = await supabase
    .from("attendance_visitors")
    .insert({
      church_id: profile.church_id,
      attendance_record_id: d.attendance_record_id,
      full_name: d.full_name,
      phone: d.phone || null,
      address: d.address || null,
      invited_by: d.invited_by || null,
      notes: d.notes || null,
      recorded_by: profile.id,
    })
    .select("id")
    .single();

  if (error) {
    return { error: error.message };
  }

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "VISITOR_RECORDED",
    recordType: "attendance_visitors",
    recordId: inserted?.id,
    details: {
      attendance_record_id: d.attendance_record_id,
      full_name: d.full_name,
    },
  });

  revalidatePath(`/attendance/${d.attendance_record_id}`);
  return { success: `First-time worshipper "${d.full_name}" added.` };
}

export async function updateVisitorStatusAction(
  visitorId: string,
  attendanceRecordId: string,
  status: VisitorFollowUpStatus
) {
  const profile = await requireRole(["administrator", "secretary"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("attendance_visitors")
    .update({ follow_up_status: status })
    .eq("id", visitorId)
    .eq("church_id", profile.church_id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/attendance/${attendanceRecordId}`);
  return { success: "Follow-up status updated." };
}