"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { logAudit } from "@/lib/audit";

const offeringSchema = z.object({
  category_id: z.string().uuid().nullable().optional(),
  category_name: z.string().trim().min(1, "Category name is required."),
  amount_lrd: z.coerce.number().min(0, "Amount cannot be negative."),
  amount_usd: z.coerce.number().min(0, "Amount cannot be negative."),
});

const titheSchema = z.object({
  member_id: z.string().uuid().nullable().optional(),
  contributor_name: z.string().trim().min(1, "Contributor name is required."),
  amount_lrd: z.coerce.number().min(0),
  amount_usd: z.coerce.number().min(0),
});

const donationSchema = z.object({
  donor_name: z.string().trim().min(1, "Donor name is required."),
  purpose: z.string().trim().optional().default(""),
  amount_lrd: z.coerce.number().min(0),
  amount_usd: z.coerce.number().min(0),
});

const expenditureSchema = z.object({
  item_description: z.string().trim().min(1, "Item description is required."),
  quantity: z.coerce.number().min(0),
  unit_cost: z.coerce.number().min(0),
  total_lrd: z.coerce.number().min(0),
  total_usd: z.coerce.number().min(0),
});

const weeklyReportSchema = z.object({
  reporting_period: z.string().trim().min(2, "Reporting period is required."),
  service_date: z.string().min(1, "Service date is required."),
  men: z.coerce.number().int().min(0),
  women: z.coerce.number().int().min(0),
  boys: z.coerce.number().int().min(0),
  girls: z.coerce.number().int().min(0),
  first_time_worshippers: z.coerce.number().int().min(0),
  married_couples: z.coerce.number().int().min(0),
  sunday_school_teacher: z.string().trim().optional().default(""),
  preacher_name: z.string().trim().optional().default(""),
  sermon_theme: z.string().trim().optional().default(""),
  scripture_text: z.string().trim().optional().default(""),
  children_dedicated_count: z.coerce.number().int().min(0),
  persons_rededicated_count: z.coerce.number().int().min(0),
  persons_saved_count: z.coerce.number().int().min(0),
  persons_baptized_count: z.coerce.number().int().min(0),
  dedicated_names: z.array(z.string().trim()).default([]),
  baptized_names: z.array(z.string().trim()).default([]),
  received_deposited_by: z.string().trim().optional().default(""),
  received_signature: z.string().trim().optional().default(""),
  prepared_by_name: z.string().trim().optional().default(""),
  prepared_signature: z.string().trim().optional().default(""),
  comments: z.string().trim().optional().default(""),
  activities_during_week: z.string().trim().optional().default(""),
  offerings: z.array(offeringSchema).default([]),
  tithes: z.array(titheSchema).default([]),
  donations: z.array(donationSchema).default([]),
  expenditures: z.array(expenditureSchema).default([]),
});

export type WeeklyReportFormInput = z.input<typeof weeklyReportSchema>;

async function replaceChildLines(
  reportId: string,
  parsed: z.infer<typeof weeklyReportSchema>
) {
  const supabase = await createClient();

  await Promise.all([
    supabase.from("weekly_report_offerings").delete().eq("report_id", reportId),
    supabase.from("weekly_report_tithes").delete().eq("report_id", reportId),
    supabase.from("weekly_report_donations").delete().eq("report_id", reportId),
    supabase
      .from("weekly_report_expenditures")
      .delete()
      .eq("report_id", reportId),
  ]);

  const cleanedOfferings = parsed.offerings
    .filter((o) => o.category_name.trim().length > 0)
    .map((o) => ({
      report_id: reportId,
      category_id: o.category_id || null,
      category_name: o.category_name,
      amount_lrd: o.amount_lrd,
      amount_usd: o.amount_usd,
    }));

  const cleanedTithes = parsed.tithes
    .filter(
      (t) =>
        t.contributor_name.trim().length > 0 &&
        (t.amount_lrd > 0 || t.amount_usd > 0)
    )
    .map((t) => ({
      report_id: reportId,
      member_id: t.member_id || null,
      contributor_name: t.contributor_name,
      amount_lrd: t.amount_lrd,
      amount_usd: t.amount_usd,
    }));

  const cleanedDonations = parsed.donations
    .filter(
      (d) =>
        d.donor_name.trim().length > 0 &&
        (d.amount_lrd > 0 || d.amount_usd > 0)
    )
    .map((d) => ({
      report_id: reportId,
      donor_name: d.donor_name,
      purpose: d.purpose || null,
      amount_lrd: d.amount_lrd,
      amount_usd: d.amount_usd,
    }));

  const cleanedExpenditures = parsed.expenditures
    .filter(
      (e) =>
        e.item_description.trim().length > 0 &&
        (e.total_lrd > 0 || e.total_usd > 0)
    )
    .map((e) => ({
      report_id: reportId,
      item_description: e.item_description,
      quantity: e.quantity,
      unit_cost: e.unit_cost,
      total_lrd: e.total_lrd,
      total_usd: e.total_usd,
    }));

  const ops = [];
  if (cleanedOfferings.length > 0) {
    ops.push(supabase.from("weekly_report_offerings").insert(cleanedOfferings));
  }
  if (cleanedTithes.length > 0) {
    ops.push(supabase.from("weekly_report_tithes").insert(cleanedTithes));
  }
  if (cleanedDonations.length > 0) {
    ops.push(supabase.from("weekly_report_donations").insert(cleanedDonations));
  }
  if (cleanedExpenditures.length > 0) {
    ops.push(
      supabase.from("weekly_report_expenditures").insert(cleanedExpenditures)
    );
  }

  const results = await Promise.all(ops);
  const failed = results.find((r) => r.error);
  if (failed?.error) {
    return { error: failed.error.message };
  }
  return { error: null };
}

export async function createWeeklyReportAction(input: WeeklyReportFormInput) {
  const profile = await requireRole(["administrator", "secretary"]);
  const parsed = weeklyReportSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const d = parsed.data;
  const supabase = await createClient();

  const dedicatedNames = d.dedicated_names.filter((n) => n.length > 0);
  const baptizedNames = d.baptized_names.filter((n) => n.length > 0);

  const { data: inserted, error } = await supabase
    .from("weekly_reports")
    .insert({
      church_id: profile.church_id,
      report_ref: "",
      reporting_period: d.reporting_period,
      service_date: d.service_date,
      status: "draft",
      men: d.men,
      women: d.women,
      boys: d.boys,
      girls: d.girls,
      first_time_worshippers: d.first_time_worshippers,
      married_couples: d.married_couples,
      sunday_school_teacher: d.sunday_school_teacher || null,
      preacher_name: d.preacher_name || null,
      sermon_theme: d.sermon_theme || null,
      scripture_text: d.scripture_text || null,
      children_dedicated_count: d.children_dedicated_count,
      persons_rededicated_count: d.persons_rededicated_count,
      persons_saved_count: d.persons_saved_count,
      persons_baptized_count: d.persons_baptized_count,
      dedicated_names: dedicatedNames,
      baptized_names: baptizedNames,
      received_deposited_by: d.received_deposited_by || null,
      received_signature: d.received_signature || null,
      prepared_by_name: d.prepared_by_name || profile.full_name,
      prepared_signature: d.prepared_signature || null,
      comments: d.comments || null,
      activities_during_week: d.activities_during_week || null,
      prepared_by: profile.id,
    })
    .select("id, report_ref")
    .single();

  if (error || !inserted) {
    return { error: error?.message ?? "Failed to create weekly report." };
  }

  const childRes = await replaceChildLines(inserted.id, d);
  if (childRes.error) {
    return {
      error: `Report header created, but line items failed: ${childRes.error}`,
    };
  }

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "WEEKLY_REPORT_CREATED",
    recordType: "weekly_reports",
    recordId: inserted.id,
    details: {
      report_ref: inserted.report_ref,
      service_date: d.service_date,
      reporting_period: d.reporting_period,
    },
  });

  revalidatePath("/weekly-reports");
  revalidatePath("/dashboard");
  return {
    success: `Weekly report ${inserted.report_ref} saved as draft.`,
    id: inserted.id,
  };
}

export async function updateWeeklyReportAction(
  reportId: string,
  input: WeeklyReportFormInput
) {
  const profile = await requireRole(["administrator", "secretary"]);
  const parsed = weeklyReportSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();

  const { data: existing, error: fetchErr } = await supabase
    .from("weekly_reports")
    .select("id, status, report_ref")
    .eq("id", reportId)
    .eq("church_id", profile.church_id)
    .single();

  if (fetchErr || !existing) {
    return { error: "Weekly report not found." };
  }

  if (existing.status !== "draft" && existing.status !== "rejected") {
    return {
      error:
        "Only Draft or Rejected reports can be edited directly. Approved reports require an amendment.",
    };
  }

  const d = parsed.data;
  const dedicatedNames = d.dedicated_names.filter((n) => n.length > 0);
  const baptizedNames = d.baptized_names.filter((n) => n.length > 0);

  const { error: updateErr } = await supabase
    .from("weekly_reports")
    .update({
      reporting_period: d.reporting_period,
      service_date: d.service_date,
      men: d.men,
      women: d.women,
      boys: d.boys,
      girls: d.girls,
      first_time_worshippers: d.first_time_worshippers,
      married_couples: d.married_couples,
      sunday_school_teacher: d.sunday_school_teacher || null,
      preacher_name: d.preacher_name || null,
      sermon_theme: d.sermon_theme || null,
      scripture_text: d.scripture_text || null,
      children_dedicated_count: d.children_dedicated_count,
      persons_rededicated_count: d.persons_rededicated_count,
      persons_saved_count: d.persons_saved_count,
      persons_baptized_count: d.persons_baptized_count,
      dedicated_names: dedicatedNames,
      baptized_names: baptizedNames,
      received_deposited_by: d.received_deposited_by || null,
      received_signature: d.received_signature || null,
      prepared_by_name: d.prepared_by_name || profile.full_name,
      prepared_signature: d.prepared_signature || null,
      comments: d.comments || null,
      activities_during_week: d.activities_during_week || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", reportId)
    .eq("church_id", profile.church_id);

  if (updateErr) {
    return { error: updateErr.message };
  }

  const childRes = await replaceChildLines(reportId, d);
  if (childRes.error) {
    return { error: childRes.error };
  }

  await logAudit({
    churchId: profile.church_id,
    userId: profile.id,
    action: "WEEKLY_REPORT_UPDATED",
    recordType: "weekly_reports",
    recordId: reportId,
    details: { report_ref: existing.report_ref },
  });

  revalidatePath("/weekly-reports");
  revalidatePath(`/weekly-reports/${reportId}`);
  revalidatePath("/dashboard");
  return {
    success: `Weekly report ${existing.report_ref} updated.`,
    id: reportId,
  };
}