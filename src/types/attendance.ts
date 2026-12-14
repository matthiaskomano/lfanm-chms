export interface AttendanceRecord {
  id: string;
  church_id: string;
  service_date: string;
  service_name: string;
  men: number;
  women: number;
  boys: number;
  girls: number;
  first_time_worshippers: number;
  married_couples: number;
  total_attendance: number;
  notes: string | null;
  recorded_by: string | null;
  created_at: string;
  updated_at: string;
}

export type VisitorFollowUpStatus =
  | "pending"
  | "contacted"
  | "visited"
  | "joined";

export interface AttendanceVisitor {
  id: string;
  church_id: string;
  attendance_record_id: string;
  full_name: string;
  phone: string | null;
  address: string | null;
  invited_by: string | null;
  follow_up_status: VisitorFollowUpStatus;
  notes: string | null;
  created_at: string;
}

export interface CheckInMemberItem {
  id: string;
  member_code: string;
  first_name: string;
  last_name: string;
  gender: string | null;
  phone: string | null;
}

export const SERVICE_PRESETS = [
  "Sunday Service",
  "Midweek Bible Study",
  "Friday Prayer Meeting",
  "Revival Service",
  "Special Conference",
  "Thanksgiving Service",
] as const;

export const VISITOR_STATUS_STYLES: Record<
  VisitorFollowUpStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "Pending",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  contacted: {
    label: "Contacted",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  visited: {
    label: "Visited",
    className: "bg-purple-50 text-purple-700 border-purple-200",
  },
  joined: {
    label: "Joined",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};