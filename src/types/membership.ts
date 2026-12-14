export type MembershipStatus =
  | "active"
  | "inactive"
  | "transferred"
  | "deceased"
  | "archived";

export type GenderOption = "Male" | "Female";

export interface MemberRecord {
  id: string;
  church_id: string;
  member_code: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  photo_url: string | null;
  gender: GenderOption | null;
  date_of_birth: string | null;
  phone: string | null;
  email: string | null;
  residential_address: string | null;
  country: string | null;
  occupation: string | null;
  marital_status: string | null;
  emergency_contact: string | null;
  date_joined: string | null;
  status: MembershipStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface MembershipHistoryItem {
  id: string;
  event_type: string;
  description: string;
  created_at: string;
  recorded_by_name: string;
}

export interface MemberMilestoneItem {
  id: string;
  record_type: "baptism" | "dedication" | "rededication" | "salvation" | "new_convert" | "followup";
  record_date: string;
  minister_responsible: string | null;
  description: string | null;
  notes: string | null;
}

export const MEMBERSHIP_STATUS_STYLES: Record<
  MembershipStatus,
  { label: string; className: string }
> = {
  active: {
    label: "Active",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  inactive: {
    label: "Inactive",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  transferred: {
    label: "Transferred",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  deceased: {
    label: "Deceased",
    className: "bg-slate-200 text-slate-700 border-slate-300",
  },
  archived: {
    label: "Archived",
    className: "bg-slate-100 text-slate-500 border-slate-200",
  },
};