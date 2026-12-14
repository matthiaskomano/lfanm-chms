import { AlertTriangle, CheckCircle2, FileEdit, Megaphone } from "lucide-react";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { AnnouncementsHub } from "@/components/announcements/announcements-hub";
import type { AnnouncementItem } from "@/types/ministry";

export const dynamic = "force-dynamic";

export default async function AnnouncementsPage() {
  const profile = await getCurrentProfile();
  const supabase = await createClient();

  const { data } = await supabase
    .from("announcements")
    .select(
      "id, church_id, title, body, priority, is_published, created_by, created_at, profiles(full_name)"
    )
    .eq("church_id", profile.church_id)
    .order("created_at", { ascending: false });

  const rawRows = (data ?? []) as Array<{
    id: string;
    church_id: string;
    title: string;
    body: string;
    priority: AnnouncementItem["priority"];
    is_published: boolean;
    created_by: string | null;
    created_at: string;
    profiles?: { full_name: string } | Array<{ full_name: string }> | null;
  }>;

  const announcements: AnnouncementItem[] = rawRows.map((row) => {
    const prof = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    return {
      id: row.id,
      church_id: row.church_id,
      title: row.title,
      body: row.body,
      priority: row.priority ?? "normal",
      is_published: row.is_published,
      created_by: row.created_by,
      author_name: prof?.full_name ?? "Church Office",
      created_at: row.created_at,
    };
  });

  const publishedCount = announcements.filter((a) => a.is_published).length;
  const draftCount = Math.max(0, announcements.length - publishedCount);
  const urgentPriorityCount = announcements.filter(
    (a) => a.priority !== "normal"
  ).length;

  const canEdit =
    profile.role === "administrator" || profile.role === "secretary";

  const kpiCards = [
    {
      title: "Published Notices",
      value: publishedCount.toLocaleString(),
      meta: "Visible to church staff",
      metaColor: "text-[#2E8B57]",
      icon: CheckCircle2,
      iconBg: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Draft / Unpublished",
      value: draftCount.toLocaleString(),
      meta: "Pending publication",
      metaColor: "text-amber-600",
      icon: FileEdit,
      iconBg: "bg-amber-50 text-amber-600",
    },
    {
      title: "Urgent / Priority",
      value: urgentPriorityCount.toLocaleString(),
      meta: "Requires immediate attention",
      metaColor: "text-rose-600",
      icon: AlertTriangle,
      iconBg: "bg-rose-50 text-rose-500",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Navy Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-4 py-5 text-white shadow-md sm:px-7">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/5 blur-2xl" />
        <div className="relative z-10 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white shadow-inner backdrop-blur-xs sm:h-14 sm:w-14">
              <Megaphone className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight text-white sm:text-2xl">
                Announcements
              </h2>
              <p className="mt-0.5 text-xs text-sky-100/90 sm:text-sm">
                Internal church notices, ministry reminders, and administrative
                updates
              </p>
            </div>
          </div>

          {/* Right Emerald Summary Pill */}
          <div className="flex w-full items-center justify-between gap-4 rounded-xl bg-[#2E8B57]/95 px-4 py-3 text-white shadow-md md:w-auto md:min-w-[220px]">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-emerald-100">
                Active Notices
              </p>
              <p className="text-xl font-bold leading-tight text-white">
                {publishedCount.toLocaleString()}{" "}
                <span className="text-xs font-normal text-emerald-100">
                  ({announcements.length.toLocaleString()} total)
                </span>
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15">
              <Megaphone className="h-5 w-5 text-white" />
            </div>
          </div>
        </div>
      </section>

      {/* 3-Card KPI Row (1-col mobile, 2-col tablet, 3-col desktop) */}
      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {kpiCards.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="flex items-center gap-3.5 rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] transition-shadow hover:shadow-md"
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full sm:h-12 sm:w-12 ${item.iconBg}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-slate-500">
                  {item.title}
                </p>
                <p className="mt-0.5 text-xl font-bold tracking-tight text-[#0D2B4E] sm:text-2xl">
                  {item.value}
                </p>
                <p
                  className={`mt-0.5 truncate text-[11px] font-semibold ${item.metaColor}`}
                >
                  {item.meta}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Announcements Hub */}
      <div className="min-w-0">
        <AnnouncementsHub announcements={announcements} canEdit={canEdit} />
      </div>
    </div>
  );
}