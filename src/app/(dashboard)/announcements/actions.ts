"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";
import { notifyRoles } from "@/lib/notifications";

const announcementSchema = z.object({
  title: z.string().trim().min(3, "Announcement title is required."),
  body: z.string().trim().min(5, "Announcement message is required."),
  priority: z.enum(["normal", "important", "urgent"]).default("normal"),
  is_published: z.boolean().default(true),
  notify_staff: z.boolean().optional().default(true),
});

export type AnnouncementInput = z.input<typeof announcementSchema>;

export async function createAnnouncementAction(input: AnnouncementInput) {
  const profile = await requireRole(["administrator", "secretary"]);
  const parsed = announcementSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const d = parsed.data;
  const supabase = await createClient();

  const { data: inserted, error } = await supabase
    .from("announcements")
    .insert({
      church_id: profile.church_id,
      title: d.title,
      body: d.body,
      priority: d.priority,
      is_published: d.is_published,
      created_by: profile.id,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { error: error?.message ?? "Failed to create announcement." };
  }

  if (d.is_published && d.notify_staff) {
    await notifyRoles({
      churchId: profile.church_id,
      roles: ["administrator", "pastor", "secretary"],
      excludeUserId: profile.id,
      title:
        d.priority === "urgent"
          ? `URGENT: ${d.title}`
          : `Announcement: ${d.title}`,
      message: d.body.slice(0, 140),
      link: "/announcements",
    });
  }

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "ANNOUNCEMENT_CREATED",
    recordType: "announcements",
    recordId: inserted.id,
    details: { title: d.title, priority: d.priority, published: d.is_published },
  });

  revalidatePath("/announcements");
  return { success: "Announcement posted." };
}

export async function updateAnnouncementAction(
  announcementId: string,
  input: AnnouncementInput
) {
  const profile = await requireRole(["administrator", "secretary"]);
  const parsed = announcementSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const d = parsed.data;
  const supabase = await createClient();

  const { error } = await supabase
    .from("announcements")
    .update({
      title: d.title,
      body: d.body,
      priority: d.priority,
      is_published: d.is_published,
      updated_at: new Date().toISOString(),
    })
    .eq("id", announcementId)
    .eq("church_id", profile.church_id);

  if (error) {
    return { error: error.message };
  }

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "ANNOUNCEMENT_UPDATED",
    recordType: "announcements",
    recordId: announcementId,
    details: { title: d.title, is_published: d.is_published },
  });

  revalidatePath("/announcements");
  return { success: "Announcement updated." };
}

export async function toggleAnnouncementPublishAction(
  announcementId: string,
  isPublished: boolean
) {
  const profile = await requireRole(["administrator", "secretary"]);
  const supabase = await createClient();

  const { error } = await supabase
    .from("announcements")
    .update({
      is_published: isPublished,
      updated_at: new Date().toISOString(),
    })
    .eq("id", announcementId)
    .eq("church_id", profile.church_id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/announcements");
  return {
    success: isPublished
      ? "Announcement published."
      : "Announcement unpublished.",
  };
}