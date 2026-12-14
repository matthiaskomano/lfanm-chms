import { createClient } from "@/lib/supabase/server";
import type { FinancialSummary } from "@/lib/dashboard/queries";
import type {
  FinancialCategory,
  LedgerTransaction,
  OfferingCategoryTotal,
  SimpleMemberOption,
  UnifiedDonationRow,
  UnifiedTitheRow,
} from "@/types/finance";

const EMPTY_SUMMARY: FinancialSummary = {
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

export async function getAuthoritativeFinancialSummary(): Promise<FinancialSummary> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_church_financial_summary");
  const raw = Array.isArray(data) ? data[0] : data;
  if (!raw) return EMPTY_SUMMARY;

  return {
    offerings_lrd: Number(raw.offerings_lrd ?? 0),
    offerings_usd: Number(raw.offerings_usd ?? 0),
    tithes_lrd: Number(raw.tithes_lrd ?? 0),
    tithes_usd: Number(raw.tithes_usd ?? 0),
    donations_lrd: Number(raw.donations_lrd ?? 0),
    donations_usd: Number(raw.donations_usd ?? 0),
    expenditure_lrd: Number(raw.expenditure_lrd ?? 0),
    expenditure_usd: Number(raw.expenditure_usd ?? 0),
    total_income_lrd: Number(raw.total_income_lrd ?? 0),
    total_income_usd: Number(raw.total_income_usd ?? 0),
    balance_lrd: Number(raw.balance_lrd ?? 0),
    balance_usd: Number(raw.balance_usd ?? 0),
  };
}

export async function getOfferingBreakdown(): Promise<OfferingCategoryTotal[]> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_offering_category_totals");
  return (data ?? []).map(
    (row: {
      category_name: string;
      total_lrd: number | string;
      total_usd: number | string;
    }) => ({
      category_name: row.category_name,
      total_lrd: Number(row.total_lrd ?? 0),
      total_usd: Number(row.total_usd ?? 0),
    })
  );
}

export async function getFinancialCategories(
  churchId: string
): Promise<FinancialCategory[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("financial_categories")
    .select("*")
    .eq("church_id", churchId)
    .order("type", { ascending: true })
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  return (data ?? []) as FinancialCategory[];
}

export async function getActiveMembersForFinance(
  churchId: string
): Promise<SimpleMemberOption[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("members")
    .select("id, member_code, first_name, middle_name, last_name")
    .eq("church_id", churchId)
    .neq("status", "archived")
    .order("last_name", { ascending: true });

  return (data ?? []).map((m) => ({
    id: m.id as string,
    member_code: m.member_code as string,
    full_name: [m.first_name, m.middle_name, m.last_name]
      .filter(Boolean)
      .join(" "),
  }));
}

export async function getDirectLedgerTransactions(
  churchId: string
): Promise<LedgerTransaction[]> {
  const supabase = await createClient();

  const [txRes, profilesRes, catRes] = await Promise.all([
    supabase
      .from("financial_transactions")
      .select("*")
      .eq("church_id", churchId)
      .is("weekly_report_id", null)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("profiles")
      .select("id, full_name")
      .eq("church_id", churchId),
    supabase
      .from("financial_categories")
      .select("id, name")
      .eq("church_id", churchId),
  ]);

  const profileMap = new Map<string, string>();
  for (const p of profilesRes.data ?? []) {
    profileMap.set(p.id as string, p.full_name as string);
  }

  const catMap = new Map<string, string>();
  for (const c of catRes.data ?? []) {
    catMap.set(c.id as string, c.name as string);
  }

  return (txRes.data ?? []).map((tx) => ({
    id: tx.id,
    reference_code: tx.reference_code ?? tx.id.slice(0, 8).toUpperCase(),
    transaction_date: tx.transaction_date,
    category_id: tx.category_id,
    category_name: tx.category_id
      ? catMap.get(tx.category_id) ?? "General"
      : tx.type === "reversal"
      ? "Reversal Entry"
      : "Uncategorized",
    type: tx.type,
    currency: tx.currency,
    amount: Number(tx.amount ?? 0),
    description: tx.description,
    contributor_name: tx.contributor_name,
    purpose: tx.purpose,
    receipt_url: tx.receipt_url,
    is_reversed: Boolean(tx.is_reversed),
    reversal_reason: tx.reversal_reason,
    reversed_transaction_id: tx.reversed_transaction_id,
    entered_by_name: profileMap.get(tx.entered_by) ?? "Staff",
    verified_by_name: tx.verified_by
      ? profileMap.get(tx.verified_by) ?? null
      : null,
    created_at: tx.created_at,
    source: "direct",
  }));
}

export async function getUnifiedDonations(
  churchId: string
): Promise<UnifiedDonationRow[]> {
  const supabase = await createClient();

  const [reportDonationsRes, directDonationsRes] = await Promise.all([
    supabase
      .from("weekly_report_donations")
      .select(
        "id, donor_name, purpose, amount_lrd, amount_usd, weekly_reports!inner(id, church_id, report_ref, service_date, status)"
      )
      .eq("weekly_reports.church_id", churchId)
      .eq("weekly_reports.status", "approved"),
    supabase
      .from("financial_transactions")
      .select(
        "id, reference_code, transaction_date, contributor_name, purpose, description, currency, amount, receipt_url, is_reversed, financial_categories!inner(name)"
      )
      .eq("church_id", churchId)
      .is("weekly_report_id", null)
      .eq("type", "income")
      .ilike("financial_categories.name", "donations"),
  ]);

  const rows: UnifiedDonationRow[] = [];

  for (const r of reportDonationsRes.data ?? []) {
    const wr = Array.isArray(r.weekly_reports)
      ? r.weekly_reports[0]
      : r.weekly_reports;
    rows.push({
      id: `wr-${r.id}`,
      date: wr?.service_date ?? "",
      donor_name: r.donor_name,
      purpose: r.purpose ?? "",
      amount_lrd: Number(r.amount_lrd ?? 0),
      amount_usd: Number(r.amount_usd ?? 0),
      source: "weekly_report",
      reference: wr?.report_ref ?? "Weekly Report",
      report_id: wr?.id ?? null,
    });
  }

  for (const d of directDonationsRes.data ?? []) {
    rows.push({
      id: d.id,
      date: d.transaction_date,
      donor_name: d.contributor_name || d.description || "Anonymous Donor",
      purpose: d.purpose || d.description || "",
      amount_lrd: d.currency === "LRD" ? Number(d.amount ?? 0) : 0,
      amount_usd: d.currency === "USD" ? Number(d.amount ?? 0) : 0,
      source: "direct",
      reference: d.reference_code ?? d.id.slice(0, 8).toUpperCase(),
      receipt_url: d.receipt_url,
      is_reversed: Boolean(d.is_reversed),
    });
  }

  return rows.sort((a, b) => b.date.localeCompare(a.date));
}

export async function getUnifiedTithes(
  churchId: string
): Promise<UnifiedTitheRow[]> {
  const supabase = await createClient();

  const [reportTithesRes, directTithesRes] = await Promise.all([
    supabase
      .from("weekly_report_tithes")
      .select(
        "id, member_id, contributor_name, amount_lrd, amount_usd, weekly_reports!inner(id, church_id, report_ref, service_date, status)"
      )
      .eq("weekly_reports.church_id", churchId)
      .eq("weekly_reports.status", "approved"),
    supabase
      .from("financial_transactions")
      .select(
        "id, reference_code, transaction_date, member_id, contributor_name, description, currency, amount, receipt_url, is_reversed, financial_categories!inner(name)"
      )
      .eq("church_id", churchId)
      .is("weekly_report_id", null)
      .eq("type", "income")
      .ilike("financial_categories.name", "tithes"),
  ]);

  const rows: UnifiedTitheRow[] = [];

  for (const t of reportTithesRes.data ?? []) {
    const wr = Array.isArray(t.weekly_reports)
      ? t.weekly_reports[0]
      : t.weekly_reports;
    rows.push({
      id: `wr-${t.id}`,
      date: wr?.service_date ?? "",
      member_id: t.member_id ?? null,
      contributor_name: t.contributor_name,
      amount_lrd: Number(t.amount_lrd ?? 0),
      amount_usd: Number(t.amount_usd ?? 0),
      source: "weekly_report",
      reference: wr?.report_ref ?? "Weekly Report",
      report_id: wr?.id ?? null,
    });
  }

  for (const d of directTithesRes.data ?? []) {
    rows.push({
      id: d.id,
      date: d.transaction_date,
      member_id: d.member_id ?? null,
      contributor_name: d.contributor_name || d.description || "Tithe Contributor",
      amount_lrd: d.currency === "LRD" ? Number(d.amount ?? 0) : 0,
      amount_usd: d.currency === "USD" ? Number(d.amount ?? 0) : 0,
      source: "direct",
      reference: d.reference_code ?? d.id.slice(0, 8).toUpperCase(),
      receipt_url: d.receipt_url,
      is_reversed: Boolean(d.is_reversed),
    });
  }

  return rows.sort((a, b) => b.date.localeCompare(a.date));
}