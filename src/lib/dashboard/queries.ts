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

export interface BranchComparisonItem {
  church_id: string;
  church_name: string;
  branch_name: string | null;
  branch_code: string;
  location: string | null;
  status: "active" | "inactive";
  is_headquarters: boolean;
  logo_url: string | null;
  total_members: number;
  active_members: number;
  latest_attendance: number;
  pending_reports: number;
  total_income_lrd: number;
  expenditure_lrd: number;
  balance_lrd: number;
  total_income_usd: number;
  expenditure_usd: number;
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
  church_id: string;
  branch_name?: string;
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
  church_id: string;
  branch_name?: string;
  title: string;
  event_date: string;
  location: string | null;
}

export interface DashboardAuditItem {
  id: string;
  church_id: string | null;
  branch_name?: string;
  action: string;
  record_type: string;
  created_at: string;
  user_name: string;
}

export interface DashboardMemberItem {
  id: string;
  church_id: string;
  branch_name?: string;
  member_code: string;
  first_name: string;
  last_name: string;
  status: string;
  created_at: string;
}

export interface DashboardAttendanceItem {
  id: string;
  church_id: string;
  branch_name?: string;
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
  branchComparison: BranchComparisonItem[];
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
  churchId: string | null,
  includeAudits: boolean
): Promise<DashboardData> {
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  let totalMembersQuery = supabase
    .from("members")
    .select("id", { count: "exact", head: true });
  let activeMembersQuery = supabase
    .from("members")
    .select("id", { count: "exact", head: true })
    .eq("status", "active");
  let attendanceQuery = supabase
    .from("attendance_records")
    .select(
      "id, church_id, service_date, service_name, total_attendance, first_time_worshippers, married_couples"
    )
    .order("service_date", { ascending: false })
    .limit(8);
  let reportsQuery = supabase
    .from("weekly_reports")
    .select(
      "id, church_id, report_ref, reporting_period, service_date, status, total_attendance, preacher_name, rejection_reason, updated_at"
    )
    .order("service_date", { ascending: false })
    .limit(60);
  let eventsQuery = supabase
    .from("events")
    .select("id, church_id, title, event_date, location")
    .gte("event_date", nowIso)
    .order("event_date", { ascending: true })
    .limit(6);
  let recentMembersQuery = supabase
    .from("members")
    .select("id, church_id, member_code, first_name, last_name, status, created_at")
    .order("created_at", { ascending: false })
    .limit(6);
  let auditQuery = supabase
    .from("audit_logs")
    .select("id, church_id, action, record_type, created_at, profiles(full_name)")
    .order("created_at", { ascending: false })
    .limit(8);

  if (churchId) {
    totalMembersQuery = totalMembersQuery.eq("church_id", churchId);
    activeMembersQuery = activeMembersQuery.eq("church_id", churchId);
    attendanceQuery = attendanceQuery.eq("church_id", churchId);
    reportsQuery = reportsQuery.eq("church_id", churchId);
    eventsQuery = eventsQuery.eq("church_id", churchId);
    recentMembersQuery = recentMembersQuery.eq("church_id", churchId);
    auditQuery = auditQuery.eq("church_id", churchId);
  }

  const [
    totalMembersRes,
    activeMembersRes,
    attendanceRes,
    reportsRes,
    eventsRes,
    financeRes,
    recentMembersRes,
    auditRes,
    branchCompRes,
  ] = await Promise.all([
    totalMembersQuery,
    activeMembersQuery,
    attendanceQuery,
    reportsQuery,
    eventsQuery,
    supabase.rpc("get_church_financial_summary", { p_church_id: churchId }),
    recentMembersQuery,
    includeAudits ? auditQuery : Promise.resolve({ data: [] }),
    includeAudits
      ? supabase.rpc("get_branch_comparison_summary")
      : Promise.resolve({ data: [] }),
  ]);

  const branchComparison: BranchComparisonItem[] =
    includeAudits && Array.isArray(branchCompRes.data)
      ? branchCompRes.data.map((row) => ({
          church_id: String(row.church_id),
          church_name: String(row.church_name ?? ""),
          branch_name: row.branch_name ? String(row.branch_name) : null,
          branch_code: String(row.branch_code ?? ""),
          location: row.location ? String(row.location) : null,
          status: row.status === "inactive" ? "inactive" : "active",
          is_headquarters: Boolean(row.is_headquarters),
          logo_url: row.logo_url ? String(row.logo_url) : null,
          total_members: Number(row.total_members ?? 0),
          active_members: Number(row.active_members ?? 0),
          latest_attendance: Number(row.latest_attendance ?? 0),
          pending_reports: Number(row.pending_reports ?? 0),
          total_income_lrd: Number(row.total_income_lrd ?? 0),
          expenditure_lrd: Number(row.expenditure_lrd ?? 0),
          balance_lrd: Number(row.balance_lrd ?? 0),
          total_income_usd: Number(row.total_income_usd ?? 0),
          expenditure_usd: Number(row.expenditure_usd ?? 0),
          balance_usd: Number(row.balance_usd ?? 0),
        }))
      : [];

  const branchNameMap = new Map<string, string>();
  for (const b of branchComparison) {
    branchNameMap.set(b.church_id, b.branch_name || b.church_name);
  }

  const attendanceRows = ((attendanceRes.data ?? []) as DashboardAttendanceItem[]).map(
    (row) => ({
      ...row,
      branch_name: branchNameMap.get(row.church_id),
    })
  );

  const allReports = ((reportsRes.data ?? []) as DashboardReportItem[]).map(
    (row) => ({
      ...row,
      branch_name: branchNameMap.get(row.church_id),
    })
  );

  // When viewing "All Churches" (churchId === null), sum each branch's latest service
  // so consolidated attendance reflects all branches without double-counting multiple services
  // from a single branch.
  const latestAttendance = churchId
    ? (attendanceRows[0]?.total_attendance ?? 0)
    : branchComparison.reduce((sum, b) => sum + (b.latest_attendance ?? 0), 0);

  const totalFirstTimers = attendanceRows.reduce(
    (acc, row) => acc + (row.first_time_worshippers ?? 0),
    0
  );

  const attendanceTrend: AttendanceTrendPoint[] = [...attendanceRows]
    .reverse()
    .map((row) => ({
      date: row.service_date,
      serviceName: row.branch_name
        ? `${row.service_name} (${row.branch_name})`
        : row.service_name,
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

  // get_church_financial_summary(p_church_id) already aggregates approved weekly reports,
  // standalone ledger entries, and direct expenses without double counting.
  const financialSummary: FinancialSummary = rawFin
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

  const rawAudits = (auditRes.data ?? []) as Array<{
    id: string;
    church_id: string | null;
    action: string;
    record_type: string;
    created_at: string;
    profiles?: { full_name: string } | Array<{ full_name: string }> | null;
  }>;

  const recentAudits: DashboardAuditItem[] = rawAudits.map((a) => {
    const prof = Array.isArray(a.profiles) ? a.profiles[0] : a.profiles;
    return {
      id: a.id,
      church_id: a.church_id,
      branch_name: a.church_id ? branchNameMap.get(a.church_id) : "Ministry-Wide",
      action: a.action,
      record_type: a.record_type,
      created_at: a.created_at,
      user_name: prof?.full_name ?? "System",
    };
  });

  const recentMembers: DashboardMemberItem[] = (
    (recentMembersRes.data ?? []) as DashboardMemberItem[]
  ).map((m) => ({
    ...m,
    branch_name: branchNameMap.get(m.church_id),
  }));

  const upcomingEvents: DashboardEventItem[] = (
    (eventsRes.data ?? []) as DashboardEventItem[]
  ).map((ev) => ({
    ...ev,
    branch_name: branchNameMap.get(ev.church_id),
  }));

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
    upcomingEvents,
    recentAudits,
    recentMembers,
    recentAttendance: attendanceRows.slice(0, 5),
    branchComparison,
  };
}