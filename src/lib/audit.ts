import { createClient } from "@/lib/supabase/server";

interface AuditParams {
  churchId: string;
  userId: string;
  action: string;
  recordType: string;
  recordId?: string;
  details?: Record<string, unknown>;
}

export async function logAudit({
  churchId,
  userId,
  action,
  recordType,
  recordId,
  details,
}: AuditParams) {
  const supabase = await createClient();
  await supabase.from("audit_logs").insert({
    church_id: churchId,
    user_id: userId,
    action,
    record_type: recordType,
    record_id: recordId ?? null,
    details: details ?? null,
  });
}