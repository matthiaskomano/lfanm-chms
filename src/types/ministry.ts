export type PastoralRecordType =
  | "baptism"
  | "dedication"
  | "salvation"
  | "rededication"
  | "new_convert"
  | "followup";

export type FollowUpStatus = "pending" | "in_progress" | "completed";

export interface PastoralRecordItem {
  id: string;
  church_id: string;
  record_type: PastoralRecordType;
  person_name: string;
  member_id: string | null;
  record_date: string;
  minister_responsible: string | null;
  description: string | null;
  notes: string | null;
  followup_status: FollowUpStatus | null;
  created_by: string | null;
  created_at: string;
}

export interface ChurchEventItem {
  id: string;
  church_id: string;
  title: string;
  event_type: string;
  department_tag: string;
  event_date: string;
  location: string | null;
  description: string | null;
  attendance_count: number;
  created_by: string | null;
  created_at: string;
}

export type AnnouncementPriority = "normal" | "important" | "urgent";

export interface AnnouncementItem {
  id: string;
  church_id: string;
  title: string;
  body: string;
  priority: AnnouncementPriority;
  is_published: boolean;
  created_by: string | null;
  author_name: string;
  created_at: string;
}

export const PASTORAL_TYPE_META: Record<
  PastoralRecordType,
  { label: string; className: string }
> = {
  baptism: {
    label: "Baptism",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  dedication: {
    label: "Child Dedication",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  salvation: {
    label: "Salvation Decision",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  rededication: {
    label: "Rededication",
    className: "bg-purple-50 text-purple-700 border-purple-200",
  },
  new_convert: {
    label: "New Convert",
    className: "bg-teal-50 text-teal-700 border-teal-200",
  },
  followup: {
    label: "Pastoral Follow-Up",
    className: "bg-slate-100 text-slate-700 border-slate-200",
  },
};

export const EVENT_TYPES = [
  "Sunday Service",
  "Prayer Meeting",
  "Conference",
  "Revival",
  "Baptism Service",
  "Wedding",
  "Funeral",
  "Church Anniversary",
  "Youth Program",
  "Evangelism Outreach",
  "Other Activity",
] as const;

export const PRIORITY_STYLES: Record<
  AnnouncementPriority,
  { label: string; className: string }
> = {
  normal: {
    label: "General",
    className: "bg-slate-100 text-slate-700 border-slate-200",
  },
  important: {
    label: "Important",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  urgent: {
    label: "Urgent",
    className: "bg-red-50 text-red-700 border-red-200",
  },
};