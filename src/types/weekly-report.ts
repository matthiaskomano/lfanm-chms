export type ReportStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "approved"
  | "rejected"
  | "archived";

export type PdfTemplateStyle = "original" | "modern";

export interface OfferingLineItem {
  id?: string;
  category_id: string | null;
  category_name: string;
  amount_lrd: number;
  amount_usd: number;
}

export interface TitheLineItem {
  id?: string;
  member_id: string | null;
  contributor_name: string;
  amount_lrd: number;
  amount_usd: number;
}

export interface DonationLineItem {
  id?: string;
  donor_name: string;
  purpose: string;
  amount_lrd: number;
  amount_usd: number;
}

export interface ExpenditureLineItem {
  id?: string;
  item_description: string;
  quantity: number;
  unit_cost: number;
  total_lrd: number;
  total_usd: number;
}

export interface WeeklyReportSummary {
  offerings_lrd: number;
  offerings_usd: number;
  tithes_lrd: number;
  tithes_usd: number;
  grand_total_lrd: number;
  grand_total_usd: number;
  donations_lrd: number;
  donations_usd: number;
  total_income_lrd: number;
  total_income_usd: number;
  total_expenditure_lrd: number;
  total_expenditure_usd: number;
  balance_lrd: number;
  balance_usd: number;
}

export interface WeeklyReportRecord {
  id: string;
  church_id: string;
  report_ref: string;
  reporting_period: string;
  service_date: string;
  status: ReportStatus;
  men: number;
  women: number;
  boys: number;
  girls: number;
  first_time_worshippers: number;
  married_couples: number;
  total_attendance: number;
  sunday_school_teacher: string | null;
  preacher_name: string | null;
  sermon_theme: string | null;
  scripture_text: string | null;
  children_dedicated_count: number;
  persons_rededicated_count: number;
  persons_saved_count: number;
  persons_baptized_count: number;
  dedicated_names: string[];
  baptized_names: string[];
  received_deposited_by: string | null;
  received_signature: string | null;
  prepared_by_name: string | null;
  prepared_signature: string | null;
  comments: string | null;
  activities_during_week: string | null;
  prepared_by: string;
  submitted_at: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface WeeklyReportFull extends WeeklyReportRecord {
  church_name: string;
  church_branch: string | null;
  church_address: string | null;
  church_logo_url?: string | null;
  prepared_by_profile_name: string;
  reviewed_by_profile_name: string | null;
  offerings: OfferingLineItem[];
  tithes: TitheLineItem[];
  donations: DonationLineItem[];
  expenditures: ExpenditureLineItem[];
  financial_summary: WeeklyReportSummary;
}

export interface ReportFormOptions {
  churchName: string;
  churchBranch: string | null;
  churchAddress: string | null;
  offeringCategories: Array<{ id: string; name: string }>;
  members: Array<{ id: string; member_code: string; full_name: string }>;
}

export interface ReportApprovalLog {
  id: string;
  version: number;
  action:
    | "submitted"
    | "under_review"
    | "approved"
    | "rejected"
    | "amended"
    | "archived";
  actor_name: string;
  comment: string | null;
  created_at: string;
}

export interface ReportVersionSnapshot {
  id: string;
  version: number;
  amended_by_name: string;
  amendment_reason: string | null;
  created_at: string;
  snapshot: WeeklyReportFull;
}