import { createClient } from "@/lib/supabase/server";

export interface FinancialSummary {
  offerings_lrd: number;
  offerings_usd: number;
  tithes_lrd: number;
  tithes_usd: number;
  donations_lrd: number;
  donations_usd: number;
  expenditure_lrd: number;
  expenditure_usd: number;
  total_income_lrd: number;
  total_income_usd: number;
  balance_lrd: number;
  balance_usd: number;
}

export interface AttendanceTrendPoint {
  date: string;
  serviceName: string;
  total: number;
  firstTimers: number;
}

export interface DashboardReportItem {
  id: string;
  report_ref: string;
  reporting_period: string;
  service_date: string;
  status: string;
  total_attendance: number;
  preacher_name: string | null;
  rejection_reason: string | null;
  updated_at: string;
}

export interface DashboardEventItem {
  id: string;
  title: string;
  event_date: string;
  location: string | null;
}

export interface DashboardAuditItem {
  id: string;
  action: string;
  record_type: string;
  created_at: string;
  user_name: string;
}

export interface DashboardMemberItem {
  id: string;
  member_code: string;
  first_name: string;
  last_name: string;
  status: string;
  created_at: string;
}

export interface DashboardAttendanceItem {
  id: string;
  service_date: string;
  service_name: string;
  total_attendance: number;
  first_time_worshippers: number;
  married_couples: number;
}

export interface DashboardData {
  totalMembers: number;
  activeMembers: number;
  latestAttendance: number;
  totalFirstTimers: number;
  financialSummary: FinancialSummary;
  attendanceTrend: AttendanceTrendPoint[];
  reportCounts: {
    draft: number;
    submitted: number;
    under_review: number;
    approved: number;
    rejected: number;
    pendingApproval: number;
  };
  recentReports: DashboardReportItem[];
  awaitingApprovalReports: DashboardReportItem[];
  upcomingEvents: DashboardEventItem[];
  recentAudits: DashboardAuditItem[];
  recentMembers: DashboardMemberItem[];
  recentAttendance: DashboardAttendanceItem[];
}

const EMPTY_FINANCE: FinancialSummary = {
  offerings_lrd: 0,
  offerings_usd: 0,
  tithes_lrd: 0,
  tithes_usd: 0,
  donations_lrd: 0,
  donations_usd: 0,
  expenditure_lrd: 0,
  expenditure_usd: 0,
  total_income_lrd: 0,
  total_income_usd: 0,
  balance_lrd: 0,
  balance_usd: 0,
};

export async function getDashboardData(
  churchId: string,
  includeAudits: boolean
): Promise<DashboardData> {
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const [
    totalMembersRes,
    activeMembersRes,
    attendanceRes,
    reportsRes,
    eventsRes,
    financeRes,
    expensesRes,
    recentMembersRes,
    auditRes,
  ] = await Promise.all([
    supabase
      .from("members")
      .select("id", { count: "exact", head: true })
      .eq("church_id", churchId),
    supabase
      .from("members")
      .select("id", { count: "exact", head: true })
      .eq("church_id", churchId)
      .eq("status", "active"),
    supabase
      .from("attendance_records")
      .select(
        "id, service_date, service_name, total_attendance, first_time_worshippers, married_couples"
      )
      .eq("church_id", churchId)
      .order("service_date", { ascending: false })
      .limit(8),
    supabase
      .from("weekly_reports")
      .select(
        "id, report_ref, reporting_period, service_date, status, total_attendance, preacher_name, rejection_reason, updated_at"
      )
      .eq("church_id", churchId)
      .order("service_date", { ascending: false })
      .limit(50),
    supabase
      .from("events")
      .select("id, title, event_date, location")
      .eq("church_id", churchId)
      .gte("event_date", nowIso)
      .order("event_date", { ascending: true })
      .limit(5),
    supabase.rpc("get_church_financial_summary"),
    supabase
      .from("expenses")
      .select("amount, currency")
      .eq("church_id", churchId),
    supabase
      .from("members")
      .select("id, member_code, first_name, last_name, status, created_at")
      .eq("church_id", churchId)
      .order("created_at", { ascending: false })
      .limit(5),
    includeAudits
      ? supabase
          .from("audit_logs")
          .select("id, action, record_type, created_at, profiles(full_name)")
          .eq("church_id", churchId)
          .order("created_at", { ascending: false })
          .limit(6)
      : Promise.resolve({ data: [] }),
  ]);

  const attendanceRows = (attendanceRes.data ?? []) as DashboardAttendanceItem[];
  const allReports = (reportsRes.data ?? []) as DashboardReportItem[];

  const latestAttendance = attendanceRows[0]?.total_attendance ?? 0;
  const totalFirstTimers = attendanceRows.reduce(
    (acc, row) => acc + (row.first_time_worshippers ?? 0),
    0
  );

  const attendanceTrend: AttendanceTrendPoint[] = [...attendanceRows]
    .reverse()
    .map((row) => ({
      date: row.service_date,
      serviceName: row.service_name,
      total: row.total_attendance ?? 0,
      firstTimers: row.first_time_worshippers ?? 0,
    }));

  const reportCounts = {
    draft: 0,
    submitted: 0,
    under_review: 0,
    approved: 0,
    rejected: 0,
    pendingApproval: 0,
  };

  for (const r of allReports) {
    if (r.status === "draft") reportCounts.draft++;
    else if (r.status === "submitted") reportCounts.submitted++;
    else if (r.status === "under_review") reportCounts.under_review++;
    else if (r.status === "approved") reportCounts.approved++;
    else if (r.status === "rejected") reportCounts.rejected++;
  }
  reportCounts.pendingApproval =
    reportCounts.submitted + reportCounts.under_review;

  const awaitingApprovalReports = allReports
    .filter((r) => r.status === "submitted" || r.status === "under_review")
    .slice(0, 5);

  const rawFin = Array.isArray(financeRes.data)
    ? financeRes.data[0]
    : financeRes.data;

  // Sum recorded expenses from the dedicated expenses table
  const expenseRows = (
    !expensesRes.error && Array.isArray(expensesRes.data)
      ? expensesRes.data
      : []
  ) as Array<{ amount: number | string; currency: string | null }>;

  let tableExpensesUsd = 0;
  let tableExpensesLrd = 0;

  for (const row of expenseRows) {
    const amt = Number(row.amount ?? 0);
    if (Number.isNaN(amt)) continue;
    if ((row.currency ?? "USD").toUpperCase() === "LRD") {
      tableExpensesLrd += amt;
    } else {
      tableExpensesUsd += amt;
    }
  }

  const baseFin: FinancialSummary = rawFin
    ? {
        offerings_lrd: Number(rawFin.offerings_lrd ?? 0),
        offerings_usd: Number(rawFin.offerings_usd ?? 0),
        tithes_lrd: Number(rawFin.tithes_lrd ?? 0),
        tithes_usd: Number(rawFin.tithes_usd ?? 0),
        donations_lrd: Number(rawFin.donations_lrd ?? 0),
        donations_usd: Number(rawFin.donations_usd ?? 0),
        expenditure_lrd: Number(rawFin.expenditure_lrd ?? 0),
        expenditure_usd: Number(rawFin.expenditure_usd ?? 0),
        total_income_lrd: Number(rawFin.total_income_lrd ?? 0),
        total_income_usd: Number(rawFin.total_income_usd ?? 0),
        balance_lrd: Number(rawFin.balance_lrd ?? 0),
        balance_usd: Number(rawFin.balance_usd ?? 0),
      }
    : { ...EMPTY_FINANCE };

  const expenditure_usd = baseFin.expenditure_usd + tableExpensesUsd;
  const expenditure_lrd = baseFin.expenditure_lrd + tableExpensesLrd;

  const financialSummary: FinancialSummary = {
    ...baseFin,
    expenditure_usd,
    expenditure_lrd,
    balance_usd: baseFin.total_income_usd - expenditure_usd,
    balance_lrd: baseFin.total_income_lrd - expenditure_lrd,
  };

  const rawAudits = (auditRes.data ?? []) as Array<{
    id: string;
    action: string;
    record_type: string;
    created_at: string;
    profiles?: { full_name: string } | Array<{ full_name: string }> | null;
  }>;

  const recentAudits: DashboardAuditItem[] = rawAudits.map((a) => {
    const prof = Array.isArray(a.profiles) ? a.profiles[0] : a.profiles;
    return {
      id: a.id,
      action: a.action,
      record_type: a.record_type,
      created_at: a.created_at,
      user_name: prof?.full_name ?? "System",
    };
  });

  return {
    totalMembers: totalMembersRes.count ?? 0,
    activeMembers: activeMembersRes.count ?? 0,
    latestAttendance,
    totalFirstTimers,
    financialSummary,
    attendanceTrend,
    reportCounts,
    recentReports: allReports.slice(0, 6),
    awaitingApprovalReports,
    upcomingEvents: (eventsRes.data ?? []) as DashboardEventItem[],
    recentAudits,
    recentMembers: (recentMembersRes.data ?? []) as DashboardMemberItem[],
    recentAttendance: attendanceRows.slice(0, 5),
  };
}