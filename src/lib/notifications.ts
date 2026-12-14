import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/types/auth";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export async function notifyRoles({
  churchId,
  roles,
  excludeUserId,
  title,
  message,
  link,
}: {
  churchId: string;
  roles: UserRole[];
  excludeUserId?: string;
  title: string;
  message: string;
  link?: string;
}) {
  const supabase = await createClient();
  const { data: recipients } = await supabase
    .from("profiles")
    .select("id")
    .eq("church_id", churchId)
    .eq("is_active", true)
    .in("role", roles);

  const ids = (recipients ?? [])
    .map((r) => r.id as string)
    .filter((id) => id !== excludeUserId);

  if (ids.length === 0) return;

  await supabase.from("notifications").insert(
    ids.map((recipientId) => ({
      church_id: churchId,
      recipient_id: recipientId,
      title,
      message,
      link: link ?? null,
    }))
  );
}

export async function notifyUser({
  churchId,
  recipientId,
  title,
  message,
  link,
}: {
  churchId: string;
  recipientId: string;
  title: string;
  message: string;
  link?: string;
}) {
  const supabase = await createClient();
  await supabase.from("notifications").insert({
    church_id: churchId,
    recipient_id: recipientId,
    title,
    message,
    link: link ?? null,
  });
}