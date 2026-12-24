import {
  endOfDay,
  endOfMonth,
  endOfWeek,
  endOfYear,
  format,
  isAfter,
  isValid,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subDays,
} from "date-fns";
import { createClient } from "@/lib/supabase/server";

export type DashboardPeriod =
  | "this_month"
  | "this_week"
  | "last_30_days"
  | "this_year"
  | "custom";

export interface CustomDateRangeInput {
  from?: string;
  to?: string;
}

export interface PeriodDateRange {
  period: DashboardPeriod;
  startDate: string;
  endDate: string;
  startIso: string;
  endIso: string;
}

export function parseDashboardPeriod(
  raw?: string | string[] | null
): DashboardPeriod {
  const value = Array.isArray(raw) ? raw[0] : raw;
  switch (value) {
    case "this_week":
    case "last_30_days":
    case "this_year":
    case "this_month":
    case "custom":
      return value;
    default:
      return "this_month";
  }
}

export function getPeriodDateRange(
  period: DashboardPeriod,
  referenceDate: Date = new Date(),
  customRange?: CustomDateRangeInput
): PeriodDateRange {
  const parsedFrom = customRange?.from ? parseISO(customRange.from) : null;
  const parsedTo = customRange?.to ? parseISO(customRange.to) : null;
  const hasValidFrom = Boolean(parsedFrom && isValid(parsedFrom));
  const hasValidTo = Boolean(parsedTo && isValid(parsedTo));

  if (hasValidFrom || hasValidTo) {
    let start = hasValidFrom ? parsedFrom! : parsedTo!;
    let end = hasValidTo ? parsedTo! : parsedFrom!;

    if (isAfter(start, end)) {
      const temp = start;
      start = end;
      end = temp;
    }

    return {
      period: "custom",
      startDate: format(start, "yyyy-MM-dd"),
      endDate: format(end, "yyyy-MM-dd"),
      startIso: startOfDay(start).toISOString(),
      endIso: endOfDay(end).toISOString(),
    };
  }

  let start: Date;
  let end: Date;
  const resolvedPeriod: DashboardPeriod =
    period === "custom" ? "this_month" : period;

  switch (resolvedPeriod) {
    case "this_week":
      start = startOfWeek(referenceDate, { weekStartsOn: 0 });
      end = endOfWeek(referenceDate, { weekStartsOn: 0 });
      break;
    case "last_30_days":
      start = subDays(referenceDate, 30);
      end = referenceDate;
      break;
    case "this_year":
      start = startOfYear(referenceDate);
      end = endOfYear(referenceDate);
      break;
    case "this_month":
    default:
      start = startOfMonth(referenceDate);
      end = endOfMonth(referenceDate);
      break;
  }

  return {
    period: resolvedPeriod,
    startDate: format(start, "yyyy-MM-dd"),
    endDate: format(end, "yyyy-MM-dd"),
    startIso: startOfDay(start).toISOString(),
    endIso: endOfDay(end).toISOString(),
  };
}

export interface FinancialSummary {
  offerings_lrd: number;
  offerings_usd: number;
  tithes_lrd: number;
  tithes_usd: number;
  donations_lrd: number;
  donations_usd: number;
  other_programs_lrd?: number;
  other_programs_usd?: number;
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
  total_reports: number;
  total_income_lrd: number;
  expenditure_lrd: number;
  balance_lrd: number;
  total_income_usd: number;
  expenditure_usd: number;
  balance_usd: number;
}

export interface BranchPerformanceItem {
  id: string;
  church_id: string;
  name: string;
  branch_name: string;
  branch_code: string;
  members: number;
  attendance: number;
  incomeUsd: number;
  incomeLrd: number;
  reports: number;
  pendingReports: number;
  status: "active" | "inactive";
}

export interface AttendanceTrendPoint {
  date: string;
  label: string;
  serviceName: string;
  total: number;
  attendance: number;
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
  period: DashboardPeriod;
  dateRange: {
    startDate: string;
    endDate: string;
  };
  newMembersInPeriod: number;
  financeFilteredByPeriod: boolean;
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
    total: number;
  };
  recentReports: DashboardReportItem[];
  awaitingApprovalReports: DashboardReportItem[];
  upcomingEvents: DashboardEventItem[];
  recentAudits: DashboardAuditItem[];
  recentMembers: DashboardMemberItem[];
  recentAttendance: DashboardAttendanceItem[];
  branchComparison: BranchComparisonItem[];
  branchPerformance: BranchPerformanceItem[];
}

const EMPTY_FINANCE: FinancialSummary = {
  offerings_lrd: 0,
  offerings_usd: 0,
  tithes_lrd: 0,
  tithes_usd: 0,
  donations_lrd: 0,
  donations_usd: 0,
  other_programs_lrd: 0,
  other_programs_usd: 0,
  expenditure_lrd: 0,
  expenditure_usd: 0,
  total_income_lrd: 0,
  total_income_usd: 0,
  balance_lrd: 0,
  balance_usd: 0,
};

function formatWeekRangeLabel(dateObj: Date): string {
  const ws = startOfWeek(dateObj, { weekStartsOn: 0 });
  const we = endOfWeek(dateObj, { weekStartsOn: 0 });
  const sameMonth = format(ws, "MMM") === format(we, "MMM");
  return sameMonth
    ? `${format(ws, "MMM d")}–${format(we, "d")}`
    : `${format(ws, "MMM d")}–${format(we, "MMM d")}`;
}

function buildAttendanceTrend(
  rows: DashboardAttendanceItem[],
  aggregateWeekly: boolean
): AttendanceTrendPoint[] {
  if (!aggregateWeekly) {
    return [...rows]
      .slice(0, 12)
      .reverse()
      .map((row) => {
        const parsed = parseISO(row.service_date);
        const label = isValid(parsed)
          ? format(parsed, "MMM d")
          : row.service_date;
        const count = row.total_attendance ?? 0;

        return {
          date: row.service_date,
          label,
          serviceName: row.branch_name
            ? `${row.service_name} (${row.branch_name})`
            : row.service_name,
          total: count,
          attendance: count,
          firstTimers: row.first_time_worshippers ?? 0,
        };
      });
  }

  const weeklyBuckets = new Map<
    string,
    {
      date: string;
      label: string;
      total: number;
      firstTimers: number;
    }
  >();

  for (const row of rows) {
    const parsed = parseISO(row.service_date);
    if (!isValid(parsed)) continue;

    const ws = startOfWeek(parsed, { weekStartsOn: 0 });
    const weekKey = format(ws, "yyyy-MM-dd");
    const existing = weeklyBuckets.get(weekKey);

    if (existing) {
      existing.total += row.total_attendance ?? 0;
      existing.firstTimers += row.first_time_worshippers ?? 0;
    } else {
      weeklyBuckets.set(weekKey, {
        date: weekKey,
        label: formatWeekRangeLabel(parsed),
        total: row.total_attendance ?? 0,
        firstTimers: row.first_time_worshippers ?? 0,
      });
    }
  }

  return Array.from(weeklyBuckets.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-12)
    .map((bucket) => ({
      date: bucket.date,
      label: bucket.label,
      serviceName: `Week of ${bucket.label}`,
      total: bucket.total,
      attendance: bucket.total,
      firstTimers: bucket.firstTimers,
    }));
}

async function fetchFinancialSummaryWithFallback(
  supabase: Awaited<ReturnType<typeof createClient>>,
  churchId: string | null,
  startDate: string,
  endDate: string
) {
  const datedRes = await supabase.rpc("get_church_financial_summary", {
    p_church_id: churchId,
    p_start_date: startDate,
    p_end_date: endDate,
  });

  if (!datedRes.error) {
    return { data: datedRes.data, filteredByPeriod: true };
  }

  const fallbackRes = await supabase.rpc("get_church_financial_summary", {
    p_church_id: churchId,
  });

  return { data: fallbackRes.data, filteredByPeriod: false };
}

async function fetchBranchComparisonWithFallback(
  supabase: Awaited<ReturnType<typeof createClient>>,
  startDate: string,
  endDate: string
) {
  const datedRes = await supabase.rpc("get_branch_comparison_summary", {
    p_start_date: startDate,
    p_end_date: endDate,
  });

  if (!datedRes.error) {
    return { data: datedRes.data, filteredByPeriod: true };
  }

  const fallbackRes = await supabase.rpc("get_branch_comparison_summary");
  return { data: fallbackRes.data, filteredByPeriod: false };
}

export async function getDashboardData(
  churchId: string | null,
  includeAudits: boolean,
  period: DashboardPeriod = "this_month",
  customRange?: CustomDateRangeInput
): Promise<DashboardData> {
  const supabase = await createClient();
  const now = new Date();
  const nowIso = now.toISOString();
  const {
    period: resolvedPeriod,
    startDate,
    endDate,
    startIso,
    endIso,
  } = getPeriodDateRange(period, now, customRange);

  // Cumulative member headcount + period growth
  let totalMembersQuery = supabase
    .from("members")
    .select("id", { count: "exact", head: true });
  let activeMembersQuery = supabase
    .from("members")
    .select("id", { count: "exact", head: true })
    .eq("status", "active");
  let newMembersPeriodQuery = supabase
    .from("members")
    .select("id", { count: "exact", head: true })
    .gte("created_at", startIso)
    .lte("created_at", endIso);

  // Period-scoped attendance for KPI & per-branch table
  let periodAttendanceQuery = supabase
    .from("attendance_records")
    .select(
      "id, church_id, service_date, service_name, total_attendance, first_time_worshippers, married_couples"
    )
    .gte("service_date", startDate)
    .lte("service_date", endDate)
    .order("service_date", { ascending: false })
    .limit(200);

  // Multi-week attendance up to period end so the 6w/12w trend line stays populated
  let trendAttendanceQuery = supabase
    .from("attendance_records")
    .select(
      "id, church_id, service_date, service_name, total_attendance, first_time_worshippers, married_couples"
    )
    .lte("service_date", endDate)
    .order("service_date", { ascending: false })
    .limit(churchId ? 24 : 120);

  // Period-scoped weekly reports
  let reportsQuery = supabase
    .from("weekly_reports")
    .select(
      "id, church_id, report_ref, reporting_period, service_date, status, total_attendance, preacher_name, rejection_reason, updated_at"
    )
    .gte("service_date", startDate)
    .lte("service_date", endDate)
    .order("service_date", { ascending: false })
    .limit(200);

  // Upcoming events remain forward-looking from today
  let eventsQuery = supabase
    .from("events")
    .select("id, church_id, title, event_date, location")
    .gte("event_date", nowIso)
    .order("event_date", { ascending: true })
    .limit(6);

  let recentMembersQuery = supabase
    .from("members")
    .select(
      "id, church_id, member_code, first_name, last_name, status, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(6);

  // Period-scoped audit feed
  let auditQuery = supabase
    .from("audit_logs")
    .select(
      "id, church_id, action, record_type, created_at, profiles(full_name)"
    )
    .gte("created_at", startIso)
    .lte("created_at", endIso)
    .order("created_at", { ascending: false })
    .limit(8);

  if (churchId) {
    totalMembersQuery = totalMembersQuery.eq("church_id", churchId);
    activeMembersQuery = activeMembersQuery.eq("church_id", churchId);
    newMembersPeriodQuery = newMembersPeriodQuery.eq("church_id", churchId);
    periodAttendanceQuery = periodAttendanceQuery.eq("church_id", churchId);
    trendAttendanceQuery = trendAttendanceQuery.eq("church_id", churchId);
    reportsQuery = reportsQuery.eq("church_id", churchId);
    eventsQuery = eventsQuery.eq("church_id", churchId);
    recentMembersQuery = recentMembersQuery.eq("church_id", churchId);
    auditQuery = auditQuery.eq("church_id", churchId);
  }

  // Ministry-wide period report & attendance rollups for Branch Performance table
  const branchReportCountQuery = includeAudits
    ? supabase
        .from("weekly_reports")
        .select("church_id, status")
        .gte("service_date", startDate)
        .lte("service_date", endDate)
    : null;

  const branchAttendancePeriodQuery = includeAudits
    ? supabase
        .from("attendance_records")
        .select("church_id, service_date, total_attendance")
        .gte("service_date", startDate)
        .lte("service_date", endDate)
        .order("service_date", { ascending: false })
        .limit(300)
    : null;

  const [
    totalMembersRes,
    activeMembersRes,
    newMembersPeriodRes,
    periodAttendanceRes,
    trendAttendanceRes,
    reportsRes,
    eventsRes,
    financeRes,
    recentMembersRes,
    auditRes,
    branchCompRes,
    branchReportCountRes,
    branchAttendancePeriodRes,
  ] = await Promise.all([
    totalMembersQuery,
    activeMembersQuery,
    newMembersPeriodQuery,
    periodAttendanceQuery,
    trendAttendanceQuery,
    reportsQuery,
    eventsQuery,
    fetchFinancialSummaryWithFallback(supabase, churchId, startDate, endDate),
    recentMembersQuery,
    includeAudits ? auditQuery : Promise.resolve({ data: [] }),
    includeAudits
      ? fetchBranchComparisonWithFallback(supabase, startDate, endDate)
      : Promise.resolve({ data: [], filteredByPeriod: false }),
    branchReportCountQuery ?? Promise.resolve({ data: [] }),
    branchAttendancePeriodQuery ?? Promise.resolve({ data: [] }),
  ]);

  // Period-scoped report counts per branch
  const reportCountByBranch = new Map<string, number>();
  const pendingCountByBranch = new Map<string, number>();
  const rawBranchReports = (branchReportCountRes.data ?? []) as Array<{
    church_id: string;
    status: string;
  }>;
  for (const row of rawBranchReports) {
    if (!row.church_id) continue;
    reportCountByBranch.set(
      row.church_id,
      (reportCountByBranch.get(row.church_id) ?? 0) + 1
    );
    if (row.status === "submitted" || row.status === "under_review") {
      pendingCountByBranch.set(
        row.church_id,
        (pendingCountByBranch.get(row.church_id) ?? 0) + 1
      );
    }
  }

  // Latest service attendance per branch inside the active reporting period
  const periodLatestAttendanceByBranch = new Map<string, number>();
  const rawBranchAttendance = (branchAttendancePeriodRes.data ?? []) as Array<{
    church_id: string;
    service_date: string;
    total_attendance: number | null;
  }>;
  for (const row of rawBranchAttendance) {
    if (!row.church_id) continue;
    if (!periodLatestAttendanceByBranch.has(row.church_id)) {
      periodLatestAttendanceByBranch.set(
        row.church_id,
        Number(row.total_attendance ?? 0)
      );
    }
  }

  const branchComparison: BranchComparisonItem[] =
    includeAudits && Array.isArray(branchCompRes.data)
      ? branchCompRes.data.map((row) => {
          const cid = String(row.church_id);
          const periodAttendance = periodLatestAttendanceByBranch.get(cid) ?? 0;

          return {
            church_id: cid,
            church_name: String(row.church_name ?? ""),
            branch_name: row.branch_name ? String(row.branch_name) : null,
            branch_code: String(row.branch_code ?? ""),
            location: row.location ? String(row.location) : null,
            status: row.status === "inactive" ? "inactive" : "active",
            is_headquarters: Boolean(row.is_headquarters),
            logo_url: row.logo_url ? String(row.logo_url) : null,
            total_members: Number(row.total_members ?? 0),
            active_members: Number(row.active_members ?? 0),
            latest_attendance: branchCompRes.filteredByPeriod
              ? Number(row.latest_attendance ?? 0)
              : periodAttendance,
            pending_reports: pendingCountByBranch.get(cid) ?? 0,
            total_reports: reportCountByBranch.get(cid) ?? 0,
            total_income_lrd: Number(row.total_income_lrd ?? 0),
            expenditure_lrd: Number(row.expenditure_lrd ?? 0),
            balance_lrd: Number(row.balance_lrd ?? 0),
            total_income_usd: Number(row.total_income_usd ?? 0),
            expenditure_usd: Number(row.expenditure_usd ?? 0),
            balance_usd: Number(row.balance_usd ?? 0),
          };
        })
      : [];

  const branchPerformance: BranchPerformanceItem[] = branchComparison.map(
    (b) => ({
      id: b.church_id,
      church_id: b.church_id,
      name: b.branch_name || b.church_name,
      branch_name: b.branch_name || b.church_name,
      branch_code: b.branch_code,
      members: b.total_members,
      attendance: b.latest_attendance,
      incomeUsd: b.total_income_usd,
      incomeLrd: b.total_income_lrd,
      reports: b.total_reports,
      pendingReports: b.pending_reports,
      status: b.status,
    })
  );

  const branchNameMap = new Map<string, string>();
  for (const b of branchComparison) {
    branchNameMap.set(b.church_id, b.branch_name || b.church_name);
  }

  const periodAttendanceRows = (
    (periodAttendanceRes.data ?? []) as DashboardAttendanceItem[]
  ).map((row) => ({
    ...row,
    branch_name: branchNameMap.get(row.church_id),
  }));

  const trendAttendanceRows = (
    (trendAttendanceRes.data ?? []) as DashboardAttendanceItem[]
  ).map((row) => ({
    ...row,
    branch_name: branchNameMap.get(row.church_id),
  }));

  const allReports = ((reportsRes.data ?? []) as DashboardReportItem[]).map(
    (row) => ({
      ...row,
      branch_name: branchNameMap.get(row.church_id),
    })
  );

  // Period-scoped latest attendance:
  // - Single branch: latest recorded service within the selected period
  // - All churches: sum of each branch's latest service within the selected period
  const latestAttendance = churchId
    ? (periodAttendanceRows[0]?.total_attendance ?? 0)
    : branchComparison.reduce((sum, b) => sum + (b.latest_attendance ?? 0), 0);

  const totalFirstTimers = periodAttendanceRows.reduce(
    (acc, row) => acc + (row.first_time_worshippers ?? 0),
    0
  );

  const attendanceTrend = buildAttendanceTrend(
    trendAttendanceRows,
    churchId === null
  );

  const reportCounts = {
    draft: 0,
    submitted: 0,
    under_review: 0,
    approved: 0,
    rejected: 0,
    pendingApproval: 0,
    total: 0,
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
  reportCounts.total =
    reportCounts.approved +
    reportCounts.pendingApproval +
    reportCounts.rejected;

  const awaitingApprovalReports = allReports
    .filter((r) => r.status === "submitted" || r.status === "under_review")
    .slice(0, 5);

  const rawFin = Array.isArray(financeRes.data)
    ? financeRes.data[0]
    : financeRes.data;

  let financialSummary: FinancialSummary = { ...EMPTY_FINANCE };
  if (rawFin) {
    const offerings_lrd = Number(rawFin.offerings_lrd ?? 0);
    const offerings_usd = Number(rawFin.offerings_usd ?? 0);
    const tithes_lrd = Number(rawFin.tithes_lrd ?? 0);
    const tithes_usd = Number(rawFin.tithes_usd ?? 0);
    const donations_lrd = Number(rawFin.donations_lrd ?? 0);
    const donations_usd = Number(rawFin.donations_usd ?? 0);
    const expenditure_lrd = Number(rawFin.expenditure_lrd ?? 0);
    const expenditure_usd = Number(rawFin.expenditure_usd ?? 0);
    const total_income_lrd = Number(rawFin.total_income_lrd ?? 0);
    const total_income_usd = Number(rawFin.total_income_usd ?? 0);
    const balance_lrd = Number(rawFin.balance_lrd ?? 0);
    const balance_usd = Number(rawFin.balance_usd ?? 0);

    const other_programs_lrd = Math.max(
      0,
      Number(
        (total_income_lrd - (offerings_lrd + tithes_lrd + donations_lrd)).toFixed(
          2
        )
      )
    );
    const other_programs_usd = Math.max(
      0,
      Number(
        (total_income_usd - (offerings_usd + tithes_usd + donations_usd)).toFixed(
          2
        )
      )
    );

    financialSummary = {
      offerings_lrd,
      offerings_usd,
      tithes_lrd,
      tithes_usd,
      donations_lrd,
      donations_usd,
      other_programs_lrd,
      other_programs_usd,
      expenditure_lrd,
      expenditure_usd,
      total_income_lrd,
      total_income_usd,
      balance_lrd,
      balance_usd,
    };
  }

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
    period: resolvedPeriod,
    dateRange: {
      startDate,
      endDate,
    },
    newMembersInPeriod: newMembersPeriodRes.count ?? 0,
    financeFilteredByPeriod: financeRes.filteredByPeriod,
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
    recentAttendance: periodAttendanceRows.slice(0, 5),
    branchComparison,
    branchPerformance,
  };
}