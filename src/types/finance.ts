export type CurrencyCode = "LRD" | "USD";
export type TransactionType = "income" | "expense" | "reversal";

export interface FinancialCategory {
  id: string;
  church_id: string;
  name: string;
  type: "income" | "expense";
  is_offering: boolean;
  department_tag: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface LedgerTransaction {
  id: string;
  reference_code: string;
  transaction_date: string;
  category_id: string | null;
  category_name: string;
  type: TransactionType;
  currency: CurrencyCode;
  amount: number;
  description: string | null;
  contributor_name: string | null;
  purpose: string | null;
  receipt_url: string | null;
  is_reversed: boolean;
  reversal_reason: string | null;
  reversed_transaction_id: string | null;
  entered_by_name: string;
  verified_by_name: string | null;
  created_at: string;
  source: "direct" | "weekly_report";
  weekly_report_id?: string | null;
  weekly_report_ref?: string | null;
}

export interface OfferingCategoryTotal {
  category_name: string;
  total_lrd: number;
  total_usd: number;
}

export interface UnifiedDonationRow {
  id: string;
  date: string;
  donor_name: string;
  purpose: string;
  amount_lrd: number;
  amount_usd: number;
  source: "weekly_report" | "direct";
  reference: string;
  report_id?: string | null;
  receipt_url?: string | null;
  is_reversed?: boolean;
}

export interface UnifiedTitheRow {
  id: string;
  date: string;
  member_id: string | null;
  contributor_name: string;
  amount_lrd: number;
  amount_usd: number;
  source: "weekly_report" | "direct";
  reference: string;
  report_id?: string | null;
  receipt_url?: string | null;
  is_reversed?: boolean;
}

export interface SimpleMemberOption {
  id: string;
  member_code: string;
  full_name: string;
}

export const DEPARTMENT_CATEGORIES = [
  "General",
  "Choir",
  "Ushers",
  "Sunday School",
  "Youth Ministry",
  "Women's Ministry",
  "Men's Ministry",
  "Evangelism",
  "Prayer Ministry",
  "Building Project",
  "Other Programs",
] as const;