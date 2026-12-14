"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";
import { notifyRoles } from "@/lib/notifications";

const eventSchema = z.object({
  title: z.string().trim().min(2, "Event title is required."),
  event_type: z.string().trim().min(2, "Event category is required."),
  department_tag: z.string().trim().default("General"),
  event_date: z.string().min(1, "Event date & time are required."),
  location: z.string().trim().optional(),
  description: z.string().trim().optional(),
  attendance_count: z.coerce.number().int().min(0).default(0),
  notify_staff: z.boolean().optional().default(false),
});

export type EventFormInput = z.input<typeof eventSchema>;

export async function createEventAction(input: EventFormInput) {
  const profile = await requireRole(["administrator", "secretary"]);
  const parsed = eventSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const d = parsed.data;
  const supabase = await createClient();

  const { data: inserted, error } = await supabase
    .from("events")
    .insert({
      church_id: profile.church_id,
      title: d.title,
      event_type: d.event_type,
      department_tag: d.department_tag || "General",
      event_date: new Date(d.event_date).toISOString(),
      location: d.location || null,
      description: d.description || null,
      attendance_count: d.attendance_count,
      created_by: profile.id,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { error: error?.message ?? "Failed to create event." };
  }

  if (d.notify_staff) {
    await notifyRoles({
      churchId: profile.church_id,
      roles: ["administrator", "pastor", "secretary"],
      excludeUserId: profile.id,
      title: `Upcoming Event: ${d.title}`,
      message: `${d.event_type} scheduled for ${d.event_date.replace("T", " ")}${
        d.location ? ` at ${d.location}` : ""
      }.`,
      link: "/events",
    });
  }

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "EVENT_CREATED",
    recordType: "events",
    recordId: inserted.id,
    details: { title: d.title, event_date: d.event_date, event_type: d.event_type },
  });

  revalidatePath("/events");
  revalidatePath("/dashboard");
  return { success: `Event "${d.title}" created.` };
}

export async function updateEventAction(eventId: string, input: EventFormInput) {
  const profile = await requireRole(["administrator", "secretary"]);
  const parsed = eventSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const d = parsed.data;
  const supabase = await createClient();

  const { error } = await supabase
    .from("events")
    .update({
      title: d.title,
      event_type: d.event_type,
      department_tag: d.department_tag || "General",
      event_date: new Date(d.event_date).toISOString(),
      location: d.location || null,
      description: d.description || null,
      attendance_count: d.attendance_count,
      updated_at: new Date().toISOString(),
    })
    .eq("id", eventId)
    .eq("church_id", profile.church_id);

  if (error) {
    return { error: error.message };
  }

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "EVENT_UPDATED",
    recordType: "events",
    recordId: eventId,
    details: { title: d.title, attendance_count: d.attendance_count },
  });

  revalidatePath("/events");
  revalidatePath("/dashboard");
  return { success: `Event "${d.title}" updated.` };
}

export async function updateEventAttendanceAction(
  eventId: string,
  attendanceCount: number
) {
  const profile = await requireRole(["administrator", "secretary"]);
  if (attendanceCount < 0 || !Number.isInteger(attendanceCount)) {
    return { error: "Attendance count must be a non-negative whole number." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("events")
    .update({
      attendance_count: attendanceCount,
      updated_at: new Date().toISOString(),
    })
    .eq("id", eventId)
    .eq("church_id", profile.church_id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/events");
  return { success: `Event attendance saved (${attendanceCount}).` };
}