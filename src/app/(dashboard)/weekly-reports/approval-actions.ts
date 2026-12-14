"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentProfile, requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";
import { notifyRoles, notifyUser } from "@/lib/notifications";
import { getWeeklyReportById } from "@/lib/weekly-reports/queries";

export async function submitWeeklyReportAction(reportId: string) {
  const profile = await requireRole(["administrator", "secretary"]);
  const supabase = await createClient();

  const { data: report, error: fetchErr } = await supabase
    .from("weekly_reports")
    .select("id, report_ref, reporting_period, status, version")
    .eq("id", reportId)
    .eq("church_id", profile.church_id)
    .single();

  if (fetchErr || !report) {
    return { error: "Weekly report not found." };
  }

  if (report.status !== "draft" && report.status !== "rejected") {
    return { error: "Only Draft or Rejected reports can be submitted." };
  }

  const now = new Date().toISOString();
  const { error: updateErr } = await supabase
    .from("weekly_reports")
    .update({
      status: "submitted",
      submitted_at: now,
      rejection_reason: null,
      updated_at: now,
    })
    .eq("id", reportId)
    .eq("church_id", profile.church_id);

  if (updateErr) {
    return { error: updateErr.message };
  }

  await supabase.from("weekly_report_approvals").insert({
    church_id: profile.church_id,
    report_id: reportId,
    version: report.version,
    action: "submitted",
    actor_id: profile.id,
    comment:
      report.status === "rejected"
        ? "Corrected and resubmitted for Pastor review."
        : "Submitted for Pastor review.",
  });

  await notifyRoles({
    churchId: profile.church_id,
    roles: ["pastor", "administrator"],
    excludeUserId: profile.id,
    title: "Weekly Report Submitted",
    message: `${report.report_ref} (${report.reporting_period}) was submitted by ${profile.full_name} for review.`,
    link: `/weekly-reports/${reportId}`,
  });

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "WEEKLY_REPORT_SUBMITTED",
    recordType: "weekly_reports",
    recordId: reportId,
    details: { report_ref: report.report_ref, version: report.version },
  });

  revalidatePath("/weekly-reports");
  revalidatePath(`/weekly-reports/${reportId}`);
  revalidatePath("/dashboard");
  return { success: `Report ${report.report_ref} submitted to the Pastor.` };
}

export async function markUnderReviewAction(reportId: string) {
  const profile = await requireRole(["pastor", "administrator"]);
  const supabase = await createClient();

  const { data: report } = await supabase
    .from("weekly_reports")
    .select("id, report_ref, status, version")
    .eq("id", reportId)
    .eq("church_id", profile.church_id)
    .single();

  if (!report || report.status !== "submitted") {
    return { error: "Only Submitted reports can be marked Under Review." };
  }

  const { error } = await supabase
    .from("weekly_reports")
    .update({
      status: "under_review",
      updated_at: new Date().toISOString(),
    })
    .eq("id", reportId)
    .eq("church_id", profile.church_id);

  if (error) {
    return { error: error.message };
  }

  await supabase.from("weekly_report_approvals").insert({
    church_id: profile.church_id,
    report_id: reportId,
    version: report.version,
    action: "under_review",
    actor_id: profile.id,
    comment: "Review started.",
  });

  revalidatePath("/weekly-reports");
  revalidatePath(`/weekly-reports/${reportId}`);
  revalidatePath("/dashboard");
  return { success: "Report marked Under Review." };
}

export async function approveWeeklyReportAction(
  reportId: string,
  comment?: string
) {
  const profile = await requireRole(["pastor", "administrator"]);
  const supabase = await createClient();

  const { data: report } = await supabase
    .from("weekly_reports")
    .select("id, report_ref, reporting_period, status, version, prepared_by")
    .eq("id", reportId)
    .eq("church_id", profile.church_id)
    .single();

  if (!report) {
    return { error: "Weekly report not found." };
  }

  if (report.status !== "submitted" && report.status !== "under_review") {
    return { error: "Only Submitted or Under Review reports can be approved." };
  }

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("weekly_reports")
    .update({
      status: "approved",
      reviewed_by: profile.id,
      reviewed_at: now,
      rejection_reason: null,
      updated_at: now,
    })
    .eq("id", reportId)
    .eq("church_id", profile.church_id);

  if (error) {
    return { error: error.message };
  }

  await supabase.from("weekly_report_approvals").insert({
    church_id: profile.church_id,
    report_id: reportId,
    version: report.version,
    action: "approved",
    actor_id: profile.id,
    comment: comment?.trim() || "Approved for official church record.",
  });

  if (report.prepared_by && report.prepared_by !== profile.id) {
    await notifyUser({
      churchId: profile.church_id,
      recipientId: report.prepared_by,
      title: "Weekly Report Approved",
      message: `${report.report_ref} (${report.reporting_period}) was approved by ${profile.full_name}. Official PDF is now ready.`,
      link: `/weekly-reports/${reportId}`,
    });
  }

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "WEEKLY_REPORT_APPROVED",
    recordType: "weekly_reports",
    recordId: reportId,
    details: {
      report_ref: report.report_ref,
      version: report.version,
      comment: comment?.trim() || null,
    },
  });

  revalidatePath("/weekly-reports");
  revalidatePath(`/weekly-reports/${reportId}`);
  revalidatePath("/dashboard");
  return {
    success: `Report ${report.report_ref} approved and locked for official PDF.`,
  };
}

const rejectSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Please provide a clear reason for rejecting the report."),
});

export async function rejectWeeklyReportAction(
  reportId: string,
  reason: string
) {
  const profile = await requireRole(["pastor", "administrator"]);
  const parsed = rejectSchema.safeParse({ reason });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const { data: report } = await supabase
    .from("weekly_reports")
    .select("id, report_ref, reporting_period, status, version, prepared_by")
    .eq("id", reportId)
    .eq("church_id", profile.church_id)
    .single();

  if (!report) {
    return { error: "Weekly report not found." };
  }

  if (report.status !== "submitted" && report.status !== "under_review") {
    return { error: "Only Submitted or Under Review reports can be rejected." };
  }

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("weekly_reports")
    .update({
      status: "rejected",
      reviewed_by: profile.id,
      reviewed_at: now,
      rejection_reason: parsed.data.reason,
      updated_at: now,
    })
    .eq("id", reportId)
    .eq("church_id", profile.church_id);

  if (error) {
    return { error: error.message };
  }

  await supabase.from("weekly_report_approvals").insert({
    church_id: profile.church_id,
    report_id: reportId,
    version: report.version,
    action: "rejected",
    actor_id: profile.id,
    comment: parsed.data.reason,
  });

  if (report.prepared_by && report.prepared_by !== profile.id) {
    await notifyUser({
      churchId: profile.church_id,
      recipientId: report.prepared_by,
      title: "Weekly Report Rejected — Correction Needed",
      message: `${report.report_ref} was returned by ${profile.full_name}: "${parsed.data.reason}"`,
      link: `/weekly-reports/${reportId}/edit`,
    });
  }

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "WEEKLY_REPORT_REJECTED",
    recordType: "weekly_reports",
    recordId: reportId,
    details: {
      report_ref: report.report_ref,
      version: report.version,
      reason: parsed.data.reason,
    },
  });

  revalidatePath("/weekly-reports");
  revalidatePath(`/weekly-reports/${reportId}`);
  revalidatePath("/dashboard");
  return { success: `Report ${report.report_ref} returned for correction.` };
}

const amendSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Provide a reason for amending this approved report."),
});

export async function amendApprovedReportAction(
  reportId: string,
  amendmentReason: string
) {
  const profile = await requireRole(["administrator", "pastor"]);
  const parsed = amendSchema.safeParse({ reason: amendmentReason });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const fullReport = await getWeeklyReportById(profile.church_id, reportId);
  if (!fullReport) {
    return { error: "Weekly report not found." };
  }

  if (fullReport.status !== "approved") {
    return { error: "Only Approved reports require a versioned amendment." };
  }

  const supabase = await createClient();

  // 1. Archive immutable JSONB snapshot of the approved version
  const { error: snapErr } = await supabase
    .from("weekly_report_versions")
    .insert({
      report_id: reportId,
      version: fullReport.version,
      snapshot: fullReport,
      amended_by: profile.id,
      amendment_reason: parsed.data.reason,
    });

  if (snapErr) {
    return { error: `Failed to save version snapshot: ${snapErr.message}` };
  }

  const nextVersion = fullReport.version + 1;
  const now = new Date().toISOString();

  // 2. Unlock report as Draft at incremented version for correction + re-approval
  const { error: updateErr } = await supabase
    .from("weekly_reports")
    .update({
      status: "draft",
      version: nextVersion,
      submitted_at: null,
      reviewed_by: null,
      reviewed_at: null,
      rejection_reason: `Amendment initiated (v${nextVersion}): ${parsed.data.reason}`,
      updated_at: now,
    })
    .eq("id", reportId)
    .eq("church_id", profile.church_id);

  if (updateErr) {
    return { error: updateErr.message };
  }

  await supabase.from("weekly_report_approvals").insert({
    church_id: profile.church_id,
    report_id: reportId,
    version: nextVersion,
    action: "amended",
    actor_id: profile.id,
    comment: `Preserved v${fullReport.version} snapshot. Reason: ${parsed.data.reason}`,
  });

  await notifyRoles({
    churchId: profile.church_id,
    roles: ["secretary", "pastor", "administrator"],
    excludeUserId: profile.id,
    title: `Report Amendment Opened (v${nextVersion})`,
    message: `${fullReport.report_ref} v${fullReport.version} was archived and reopened as v${nextVersion} draft: "${parsed.data.reason}"`,
    link: `/weekly-reports/${reportId}/edit`,
  });

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "WEEKLY_REPORT_AMENDED",
    recordType: "weekly_reports",
    recordId: reportId,
    details: {
      report_ref: fullReport.report_ref,
      archived_version: fullReport.version,
      new_version: nextVersion,
      reason: parsed.data.reason,
    },
  });

  revalidatePath("/weekly-reports");
  revalidatePath(`/weekly-reports/${reportId}`);
  revalidatePath("/dashboard");
  return {
    success: `Version v${fullReport.version} preserved. Report reopened as v${nextVersion} draft.`,
  };
}

export async function archiveWeeklyReportAction(reportId: string) {
  const profile = await requireRole(["administrator"]);
  const supabase = await createClient();

  const { data: report } = await supabase
    .from("weekly_reports")
    .select("id, report_ref, version")
    .eq("id", reportId)
    .eq("church_id", profile.church_id)
    .single();

  if (!report) {
    return { error: "Weekly report not found." };
  }

  const { error } = await supabase
    .from("weekly_reports")
    .update({ status: "archived", updated_at: new Date().toISOString() })
    .eq("id", reportId)
    .eq("church_id", profile.church_id);

  if (error) {
    return { error: error.message };
  }

  await supabase.from("weekly_report_approvals").insert({
    church_id: profile.church_id,
    report_id: reportId,
    version: report.version,
    action: "archived",
    actor_id: profile.id,
    comment: "Archived by Administrator.",
  });

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "WEEKLY_REPORT_ARCHIVED",
    recordType: "weekly_reports",
    recordId: reportId,
    details: { report_ref: report.report_ref },
  });

  revalidatePath("/weekly-reports");
  revalidatePath(`/weekly-reports/${reportId}`);
  return { success: `Report ${report.report_ref} archived.` };
}

export async function markNotificationReadAction(notificationId: string) {
  const profile = await getCurrentProfile();
  const supabase = await createClient();
  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId)
    .eq("recipient_id", profile.id);
  revalidatePath("/", "layout");
}

export async function markAllNotificationsReadAction() {
  const profile = await getCurrentProfile();
  const supabase = await createClient();
  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("recipient_id", profile.id)
    .eq("is_read", false);
  revalidatePath("/", "layout");
}