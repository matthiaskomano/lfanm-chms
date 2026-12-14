import { createClient } from "@/lib/supabase/server";
import type {
  DonationLineItem,
  ExpenditureLineItem,
  OfferingLineItem,
  PdfTemplateStyle,
  ReportApprovalLog,
  ReportFormOptions,
  ReportVersionSnapshot,
  TitheLineItem,
  WeeklyReportFull,
  WeeklyReportRecord,
  WeeklyReportSummary,
} from "@/types/weekly-report";

const EMPTY_SUMMARY: WeeklyReportSummary = {
  offerings_lrd: 0,
  offerings_usd: 0,
  tithes_lrd: 0,
  tithes_usd: 0,
  grand_total_lrd: 0,
  grand_total_usd: 0,
  donations_lrd: 0,
  donations_usd: 0,
  total_income_lrd: 0,
  total_income_usd: 0,
  total_expenditure_lrd: 0,
  total_expenditure_usd: 0,
  balance_lrd: 0,
  balance_usd: 0,
};

export async function getChurchDefaultPdfTemplate(
  churchId: string
): Promise<PdfTemplateStyle> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("church_settings")
    .select("default_template")
    .eq("church_id", churchId)
    .single();

  return data?.default_template === "modern" ? "modern" : "original";
}

export async function getWeeklyReportFormOptions(
  churchId: string
): Promise<ReportFormOptions> {
  const supabase = await createClient();

  const [churchRes, categoriesRes, membersRes] = await Promise.all([
    supabase
      .from("churches")
      .select("name, branch_name, address")
      .eq("id", churchId)
      .single(),
    supabase
      .from("financial_categories")
      .select("id, name")
      .eq("church_id", churchId)
      .eq("type", "income")
      .eq("is_offering", true)
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("members")
      .select("id, member_code, first_name, middle_name, last_name")
      .eq("church_id", churchId)
      .neq("status", "archived")
      .order("last_name", { ascending: true }),
  ]);

  const members = (membersRes.data ?? []).map((m) => ({
    id: m.id as string,
    member_code: m.member_code as string,
    full_name: [m.first_name, m.middle_name, m.last_name]
      .filter(Boolean)
      .join(" "),
  }));

  return {
    churchName: churchRes.data?.name ?? "Life for All Nations Ministry",
    churchBranch: churchRes.data?.branch_name ?? "Word of Life Victory Center",
    churchAddress:
      churchRes.data?.address ??
      "The Center of Testimony, Gbatu's Quarter, Ganta, Nimba County, Liberia",
    offeringCategories: (categoriesRes.data ?? []) as Array<{
      id: string;
      name: string;
    }>,
    members,
  };
}

export async function getWeeklyReportsList(
  churchId: string
): Promise<WeeklyReportRecord[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("weekly_reports")
    .select("*")
    .eq("church_id", churchId)
    .order("service_date", { ascending: false })
    .order("created_at", { ascending: false });

  return (data ?? []) as WeeklyReportRecord[];
}

export async function getWeeklyReportById(
  churchId: string,
  reportId: string
): Promise<WeeklyReportFull | null> {
  const supabase = await createClient();

  const [
    reportRes,
    churchRes,
    offeringsRes,
    tithesRes,
    donationsRes,
    expendituresRes,
    summaryRes,
  ] = await Promise.all([
    supabase
      .from("weekly_reports")
      .select("*")
      .eq("id", reportId)
      .eq("church_id", churchId)
      .single(),
    supabase
      .from("churches")
      .select("name, branch_name, address, logo_url")
      .eq("id", churchId)
      .single(),
    supabase
      .from("weekly_report_offerings")
      .select("id, category_id, category_name, amount_lrd, amount_usd")
      .eq("report_id", reportId),
    supabase
      .from("weekly_report_tithes")
      .select("id, member_id, contributor_name, amount_lrd, amount_usd")
      .eq("report_id", reportId),
    supabase
      .from("weekly_report_donations")
      .select("id, donor_name, purpose, amount_lrd, amount_usd")
      .eq("report_id", reportId),
    supabase
      .from("weekly_report_expenditures")
      .select("id, item_description, quantity, unit_cost, total_lrd, total_usd")
      .eq("report_id", reportId),
    supabase.rpc("get_weekly_report_financial_summary", {
      p_report_id: reportId,
    }),
  ]);

  if (reportRes.error || !reportRes.data) {
    return null;
  }

  const report = reportRes.data as WeeklyReportRecord;

  const profileIds = [report.prepared_by, report.reviewed_by].filter(
    Boolean
  ) as string[];

  const profileNameMap = new Map<string, string>();
  if (profileIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", profileIds);
    for (const p of profiles ?? []) {
      profileNameMap.set(p.id as string, p.full_name as string);
    }
  }

  const rawSummary = Array.isArray(summaryRes.data)
    ? summaryRes.data[0]
    : summaryRes.data;

  const financial_summary: WeeklyReportSummary = rawSummary
    ? {
        offerings_lrd: Number(rawSummary.offerings_lrd ?? 0),
        offerings_usd: Number(rawSummary.offerings_usd ?? 0),
        tithes_lrd: Number(rawSummary.tithes_lrd ?? 0),
        tithes_usd: Number(rawSummary.tithes_usd ?? 0),
        grand_total_lrd: Number(rawSummary.grand_total_lrd ?? 0),
        grand_total_usd: Number(rawSummary.grand_total_usd ?? 0),
        donations_lrd: Number(rawSummary.donations_lrd ?? 0),
        donations_usd: Number(rawSummary.donations_usd ?? 0),
        total_income_lrd: Number(rawSummary.total_income_lrd ?? 0),
        total_income_usd: Number(rawSummary.total_income_usd ?? 0),
        total_expenditure_lrd: Number(rawSummary.total_expenditure_lrd ?? 0),
        total_expenditure_usd: Number(rawSummary.total_expenditure_usd ?? 0),
        balance_lrd: Number(rawSummary.balance_lrd ?? 0),
        balance_usd: Number(rawSummary.balance_usd ?? 0),
      }
    : EMPTY_SUMMARY;

  return {
    ...report,
    church_name: churchRes.data?.name ?? "Life for All Nations Ministry",
    church_branch: churchRes.data?.branch_name ?? "Word of Life Victory Center",
    church_address:
      churchRes.data?.address ??
      "The Center of Testimony, Gbatu's Quarter, Ganta, Nimba County, Liberia",
    church_logo_url: churchRes.data?.logo_url ?? null,
    prepared_by_profile_name:
      profileNameMap.get(report.prepared_by) ??
      report.prepared_by_name ??
      "Church Secretary",
    reviewed_by_profile_name: report.reviewed_by
      ? profileNameMap.get(report.reviewed_by) ?? null
      : null,
    offerings: (offeringsRes.data ?? []).map((o) => ({
      id: o.id,
      category_id: o.category_id,
      category_name: o.category_name,
      amount_lrd: Number(o.amount_lrd ?? 0),
      amount_usd: Number(o.amount_usd ?? 0),
    })) as OfferingLineItem[],
    tithes: (tithesRes.data ?? []).map((t) => ({
      id: t.id,
      member_id: t.member_id,
      contributor_name: t.contributor_name,
      amount_lrd: Number(t.amount_lrd ?? 0),
      amount_usd: Number(t.amount_usd ?? 0),
    })) as TitheLineItem[],
    donations: (donationsRes.data ?? []).map((d) => ({
      id: d.id,
      donor_name: d.donor_name,
      purpose: d.purpose ?? "",
      amount_lrd: Number(d.amount_lrd ?? 0),
      amount_usd: Number(d.amount_usd ?? 0),
    })) as DonationLineItem[],
    expenditures: (expendituresRes.data ?? []).map((e) => ({
      id: e.id,
      item_description: e.item_description,
      quantity: Number(e.quantity ?? 1),
      unit_cost: Number(e.unit_cost ?? 0),
      total_lrd: Number(e.total_lrd ?? 0),
      total_usd: Number(e.total_usd ?? 0),
    })) as ExpenditureLineItem[],
    financial_summary,
  };
}

export async function getWeeklyReportVersionSnapshot(
  churchId: string,
  reportId: string,
  versionId: string
): Promise<WeeklyReportFull | null> {
  const supabase = await createClient();

  const { data: parentReport } = await supabase
    .from("weekly_reports")
    .select("id")
    .eq("id", reportId)
    .eq("church_id", churchId)
    .single();

  if (!parentReport) return null;

  const { data: ver } = await supabase
    .from("weekly_report_versions")
    .select("snapshot")
    .eq("id", versionId)
    .eq("report_id", reportId)
    .single();

  if (!ver?.snapshot) return null;
  return ver.snapshot as WeeklyReportFull;
}

export async function getWeeklyReportWorkflowHistory(
  churchId: string,
  reportId: string
): Promise<{
  approvals: ReportApprovalLog[];
  versions: ReportVersionSnapshot[];
}> {
  const supabase = await createClient();

  const [approvalsRes, versionsRes] = await Promise.all([
    supabase
      .from("weekly_report_approvals")
      .select("id, version, action, comment, created_at, profiles(full_name)")
      .eq("church_id", churchId)
      .eq("report_id", reportId)
      .order("created_at", { ascending: false }),
    supabase
      .from("weekly_report_versions")
      .select(
        "id, version, snapshot, amendment_reason, created_at, profiles(full_name)"
      )
      .eq("report_id", reportId)
      .order("version", { ascending: false }),
  ]);

  const rawApprovals = (approvalsRes.data ?? []) as Array<{
    id: string;
    version: number;
    action: ReportApprovalLog["action"];
    comment: string | null;
    created_at: string;
    profiles?: { full_name: string } | Array<{ full_name: string }> | null;
  }>;

  const approvals: ReportApprovalLog[] = rawApprovals.map((a) => {
    const prof = Array.isArray(a.profiles) ? a.profiles[0] : a.profiles;
    return {
      id: a.id,
      version: a.version,
      action: a.action,
      actor_name: prof?.full_name ?? "Church Staff",
      comment: a.comment,
      created_at: a.created_at,
    };
  });

  const rawVersions = (versionsRes.data ?? []) as Array<{
    id: string;
    version: number;
    snapshot: WeeklyReportFull;
    amendment_reason: string | null;
    created_at: string;
    profiles?: { full_name: string } | Array<{ full_name: string }> | null;
  }>;

  const versions: ReportVersionSnapshot[] = rawVersions.map((v) => {
    const prof = Array.isArray(v.profiles) ? v.profiles[0] : v.profiles;
    return {
      id: v.id,
      version: v.version,
      amended_by_name: prof?.full_name ?? "Authorized User",
      amendment_reason: v.amendment_reason,
      created_at: v.created_at,
      snapshot: v.snapshot,
    };
  });

  return { approvals, versions };
}