import { format, parseISO } from "date-fns";
import { createClient } from "@/lib/supabase/server";

export interface MonthlyFinancePoint {
  monthKey: string;
  monthLabel: string;
  incomeLrd: number;
  expenseLrd: number;
  incomeUsd: number;
  expenseUsd: number;
}

export interface MonthlyAttendancePoint {
  monthKey: string;
  monthLabel: string;
  services: number;
  totalAttendance: number;
  avgAttendance: number;
  men: number;
  women: number;
  boys: number;
  girls: number;
  firstTimers: number;
  marriedCouples: number;
}

export interface AnalyticsBundle {
  churchName: string;
  churchBranch: string | null;
  churchAddress: string | null;
  startDate: string;
  endDate: string;
  membership: {
    total: number;
    active: number;
    inactive: number;
    archived: number;
    newInPeriod: number;
    male: number;
    female: number;
    byStatus: Array<{ status: string; count: number }>;
  };
  attendance: {
    servicesCount: number;
    totalAttendance: number;
    avgAttendance: number;
    men: number;
    women: number;
    boys: number;
    girls: number;
    firstTimers: number;
    marriedCouples: number;
    monthly: MonthlyAttendancePoint[];
  };
  finance: {
    offeringsLrd: number;
    offeringsUsd: number;
    tithesLrd: number;
    tithesUsd: number;
    donationsLrd: number;
    donationsUsd: number;
    otherIncomeLrd: number;
    otherIncomeUsd: number;
    totalIncomeLrd: number;
    totalIncomeUsd: number;
    expenditureLrd: number;
    expenditureUsd: number;
    balanceLrd: number;
    balanceUsd: number;
    monthly: MonthlyFinancePoint[];
  };
  pastoral: {
    baptisms: number;
    dedications: number;
    salvations: number;
    rededications: number;
    newConverts: number;
    followups: number;
  };
  general: {
    approvedReportsCount: number;
    eventsCount: number;
    recentReports: Array<{
      id: string;
      report_ref: string;
      service_date: string;
      reporting_period: string;
      total_attendance: number;
      preacher_name: string | null;
      status: string;
    }>;
  };
}

function addCents(a: number, b: number): number {
  return (Math.round(a * 100) + Math.round(b * 100)) / 100;
}

function subCents(a: number, b: number): number {
  return (Math.round(a * 100) - Math.round(b * 100)) / 100;
}

export async function getAnalyticsBundle(
  churchId: string,
  startDate: string,
  endDate: string
): Promise<AnalyticsBundle> {
  const supabase = await createClient();

  const [
    churchRes,
    membersRes,
    attendanceRes,
    reportsRes,
    directTxRes,
    pastoralRes,
    eventsRes,
  ] = await Promise.all([
    supabase
      .from("churches")
      .select("name, branch_name, address")
      .eq("id", churchId)
      .single(),
    supabase
      .from("members")
      .select("id, gender, status, date_joined, created_at")
      .eq("church_id", churchId),
    supabase
      .from("attendance_records")
      .select(
        "service_date, men, women, boys, girls, total_attendance, first_time_worshippers, married_couples"
      )
      .eq("church_id", churchId)
      .gte("service_date", startDate)
      .lte("service_date", endDate)
      .order("service_date", { ascending: true }),
    supabase
      .from("weekly_reports")
      .select(
        "id, report_ref, service_date, reporting_period, total_attendance, preacher_name, status, children_dedicated_count, persons_rededicated_count, persons_saved_count, persons_baptized_count"
      )
      .eq("church_id", churchId)
      .gte("service_date", startDate)
      .lte("service_date", endDate)
      .order("service_date", { ascending: false }),
    supabase
      .from("financial_transactions")
      .select(
        "transaction_date, type, currency, amount, financial_categories(name, is_offering)"
      )
      .eq("church_id", churchId)
      .is("weekly_report_id", null)
      .eq("is_reversed", false)
      .in("type", ["income", "expense"])
      .gte("transaction_date", startDate)
      .lte("transaction_date", endDate),
    supabase
      .from("pastoral_records")
      .select("record_type, record_date")
      .eq("church_id", churchId)
      .gte("record_date", startDate)
      .lte("record_date", endDate),
    supabase
      .from("events")
      .select("id, event_date")
      .eq("church_id", churchId)
      .gte("event_date", `${startDate}T00:00:00Z`)
      .lte("event_date", `${endDate}T23:59:59Z`),
  ]);

  const members = membersRes.data ?? [];
  const attendanceRows = attendanceRes.data ?? [];
  const reportRows = reportsRes.data ?? [];
  const approvedReports = reportRows.filter((r) => r.status === "approved");
  const approvedReportIds = approvedReports.map((r) => r.id as string);

  // Fetch financial child lines for approved reports in range
  const [offRes, titheRes, donRes, expRes] =
    approvedReportIds.length > 0
      ? await Promise.all([
          supabase
            .from("weekly_report_offerings")
            .select("report_id, amount_lrd, amount_usd")
            .in("report_id", approvedReportIds),
          supabase
            .from("weekly_report_tithes")
            .select("report_id, amount_lrd, amount_usd")
            .in("report_id", approvedReportIds),
          supabase
            .from("weekly_report_donations")
            .select("report_id, amount_lrd, amount_usd")
            .in("report_id", approvedReportIds),
          supabase
            .from("weekly_report_expenditures")
            .select("report_id, total_lrd, total_usd")
            .in("report_id", approvedReportIds),
        ])
      : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];

  // 1. MEMBERSHIP METRICS
  const statusMap = new Map<string, number>();
  let male = 0;
  let female = 0;
  let newInPeriod = 0;

  for (const m of members) {
    const st = String(m.status ?? "active");
    statusMap.set(st, (statusMap.get(st) ?? 0) + 1);
    if (m.gender === "Male") male++;
    if (m.gender === "Female") female++;
    const joinDate = (m.date_joined ?? m.created_at ?? "").slice(0, 10);
    if (joinDate >= startDate && joinDate <= endDate) newInPeriod++;
  }

  // 2. ATTENDANCE METRICS
  const attMonthMap = new Map<string, MonthlyAttendancePoint>();
  let attMen = 0,
    attWomen = 0,
    attBoys = 0,
    attGirls = 0,
    attTotal = 0,
    attFirst = 0,
    attCouples = 0;

  for (const a of attendanceRows) {
    attMen += a.men ?? 0;
    attWomen += a.women ?? 0;
    attBoys += a.boys ?? 0;
    attGirls += a.girls ?? 0;
    attTotal += a.total_attendance ?? 0;
    attFirst += a.first_time_worshippers ?? 0;
    attCouples += a.married_couples ?? 0;

    const dt = parseISO(a.service_date);
    const mKey = format(dt, "yyyy-MM");
    const bucket = attMonthMap.get(mKey) ?? {
      monthKey: mKey,
      monthLabel: format(dt, "MMM yyyy"),
      services: 0,
      totalAttendance: 0,
      avgAttendance: 0,
      men: 0,
      women: 0,
      boys: 0,
      girls: 0,
      firstTimers: 0,
      marriedCouples: 0,
    };

    bucket.services += 1;
    bucket.totalAttendance += a.total_attendance ?? 0;
    bucket.men += a.men ?? 0;
    bucket.women += a.women ?? 0;
    bucket.boys += a.boys ?? 0;
    bucket.girls += a.girls ?? 0;
    bucket.firstTimers += a.first_time_worshippers ?? 0;
    bucket.marriedCouples += a.married_couples ?? 0;
    bucket.avgAttendance = Math.round(bucket.totalAttendance / bucket.services);
    attMonthMap.set(mKey, bucket);
  }

  // 3. FINANCIAL METRICS (LRD & USD SEPARATE)
  const reportDateById = new Map<string, string>();
  for (const r of approvedReports) {
    reportDateById.set(r.id as string, r.service_date as string);
  }

  const finMonthMap = new Map<string, MonthlyFinancePoint>();
  const ensureFinMonth = (dateStr: string) => {
    const dt = parseISO(dateStr);
    const key = format(dt, "yyyy-MM");
    let entry = finMonthMap.get(key);
    if (!entry) {
      entry = {
        monthKey: key,
        monthLabel: format(dt, "MMM yyyy"),
        incomeLrd: 0,
        expenseLrd: 0,
        incomeUsd: 0,
        expenseUsd: 0,
      };
      finMonthMap.set(key, entry);
    }
    return entry;
  };

  let offeringsLrd = 0,
    offeringsUsd = 0,
    tithesLrd = 0,
    tithesUsd = 0,
    donationsLrd = 0,
    donationsUsd = 0,
    otherIncomeLrd = 0,
    otherIncomeUsd = 0,
    expenditureLrd = 0,
    expenditureUsd = 0;

  for (const o of offRes.data ?? []) {
    const lrd = Number(o.amount_lrd ?? 0);
    const usd = Number(o.amount_usd ?? 0);
    offeringsLrd = addCents(offeringsLrd, lrd);
    offeringsUsd = addCents(offeringsUsd, usd);
    const dStr = reportDateById.get(o.report_id);
    if (dStr) {
      const m = ensureFinMonth(dStr);
      m.incomeLrd = addCents(m.incomeLrd, lrd);
      m.incomeUsd = addCents(m.incomeUsd, usd);
    }
  }

  for (const t of titheRes.data ?? []) {
    const lrd = Number(t.amount_lrd ?? 0);
    const usd = Number(t.amount_usd ?? 0);
    tithesLrd = addCents(tithesLrd, lrd);
    tithesUsd = addCents(tithesUsd, usd);
    const dStr = reportDateById.get(t.report_id);
    if (dStr) {
      const m = ensureFinMonth(dStr);
      m.incomeLrd = addCents(m.incomeLrd, lrd);
      m.incomeUsd = addCents(m.incomeUsd, usd);
    }
  }

  for (const d of donRes.data ?? []) {
    const lrd = Number(d.amount_lrd ?? 0);
    const usd = Number(d.amount_usd ?? 0);
    donationsLrd = addCents(donationsLrd, lrd);
    donationsUsd = addCents(donationsUsd, usd);
    const dStr = reportDateById.get(d.report_id);
    if (dStr) {
      const m = ensureFinMonth(dStr);
      m.incomeLrd = addCents(m.incomeLrd, lrd);
      m.incomeUsd = addCents(m.incomeUsd, usd);
    }
  }

  for (const ex of expRes.data ?? []) {
    const lrd = Number(ex.total_lrd ?? 0);
    const usd = Number(ex.total_usd ?? 0);
    expenditureLrd = addCents(expenditureLrd, lrd);
    expenditureUsd = addCents(expenditureUsd, usd);
    const dStr = reportDateById.get(ex.report_id);
    if (dStr) {
      const m = ensureFinMonth(dStr);
      m.expenseLrd = addCents(m.expenseLrd, lrd);
      m.expenseUsd = addCents(m.expenseUsd, usd);
    }
  }

  // Add non-duplicate standalone ledger transactions
  for (const tx of directTxRes.data ?? []) {
    const amt = Number(tx.amount ?? 0);
    const catObj = Array.isArray(tx.financial_categories)
      ? tx.financial_categories[0]
      : tx.financial_categories;
    const catName = String(catObj?.name ?? "").toLowerCase();
    const isOff = Boolean(catObj?.is_offering);
    const m = ensureFinMonth(tx.transaction_date);

    if (tx.type === "expense") {
      if (tx.currency === "LRD") {
        expenditureLrd = addCents(expenditureLrd, amt);
        m.expenseLrd = addCents(m.expenseLrd, amt);
      } else {
        expenditureUsd = addCents(expenditureUsd, amt);
        m.expenseUsd = addCents(m.expenseUsd, amt);
      }
    } else if (tx.type === "income") {
      if (tx.currency === "LRD") {
        m.incomeLrd = addCents(m.incomeLrd, amt);
        if (isOff) offeringsLrd = addCents(offeringsLrd, amt);
        else if (catName === "tithes") tithesLrd = addCents(tithesLrd, amt);
        else if (catName === "donations")
          donationsLrd = addCents(donationsLrd, amt);
        else otherIncomeLrd = addCents(otherIncomeLrd, amt);
      } else {
        m.incomeUsd = addCents(m.incomeUsd, amt);
        if (isOff) offeringsUsd = addCents(offeringsUsd, amt);
        else if (catName === "tithes") tithesUsd = addCents(tithesUsd, amt);
        else if (catName === "donations")
          donationsUsd = addCents(donationsUsd, amt);
        else otherIncomeUsd = addCents(otherIncomeUsd, amt);
      }
    }
  }

  const totalIncomeLrd = addCents(
    addCents(offeringsLrd, tithesLrd),
    addCents(donationsLrd, otherIncomeLrd)
  );
  const totalIncomeUsd = addCents(
    addCents(offeringsUsd, tithesUsd),
    addCents(donationsUsd, otherIncomeUsd)
  );

  // 4. PASTORAL METRICS
  const pastoralRows = pastoralRes.data ?? [];
  const countPastoral = (t: string) =>
    pastoralRows.filter((p) => p.record_type === t).length;

  return {
    churchName: churchRes.data?.name ?? "Life for All Nations Ministry",
    churchBranch: churchRes.data?.branch_name ?? "Word of Life Victory Center",
    churchAddress:
      churchRes.data?.address ??
      "The Center of Testimony, Gbatu's Quarter, Ganta, Nimba County, Liberia",
    startDate,
    endDate,
    membership: {
      total: members.length,
      active: statusMap.get("active") ?? 0,
      inactive: statusMap.get("inactive") ?? 0,
      archived: statusMap.get("archived") ?? 0,
      newInPeriod,
      male,
      female,
      byStatus: Array.from(statusMap.entries()).map(([status, count]) => ({
        status,
        count,
      })),
    },
    attendance: {
      servicesCount: attendanceRows.length,
      totalAttendance: attTotal,
      avgAttendance:
        attendanceRows.length > 0
          ? Math.round(attTotal / attendanceRows.length)
          : 0,
      men: attMen,
      women: attWomen,
      boys: attBoys,
      girls: attGirls,
      firstTimers: attFirst,
      marriedCouples: attCouples,
      monthly: Array.from(attMonthMap.values()).sort((a, b) =>
        a.monthKey.localeCompare(b.monthKey)
      ),
    },
    finance: {
      offeringsLrd,
      offeringsUsd,
      tithesLrd,
      tithesUsd,
      donationsLrd,
      donationsUsd,
      otherIncomeLrd,
      otherIncomeUsd,
      totalIncomeLrd,
      totalIncomeUsd,
      expenditureLrd,
      expenditureUsd,
      balanceLrd: subCents(totalIncomeLrd, expenditureLrd),
      balanceUsd: subCents(totalIncomeUsd, expenditureUsd),
      monthly: Array.from(finMonthMap.values()).sort((a, b) =>
        a.monthKey.localeCompare(b.monthKey)
      ),
    },
    pastoral: {
      baptisms: countPastoral("baptism"),
      dedications: countPastoral("dedication"),
      salvations: countPastoral("salvation"),
      rededications: countPastoral("rededication"),
      newConverts: countPastoral("new_convert"),
      followups: countPastoral("followup"),
    },
    general: {
      approvedReportsCount: approvedReports.length,
      eventsCount: (eventsRes.data ?? []).length,
      recentReports: reportRows.slice(0, 15).map((r) => ({
        id: r.id as string,
        report_ref: r.report_ref as string,
        service_date: r.service_date as string,
        reporting_period: r.reporting_period as string,
        total_attendance: Number(r.total_attendance ?? 0),
        preacher_name: (r.preacher_name as string | null) ?? null,
        status: r.status as string,
      })),
    },
  };
}