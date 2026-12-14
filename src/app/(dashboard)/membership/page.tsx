import { Archive, TrendingUp, UserCheck, UserMinus, Users } from "lucide-react";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { MembersDirectory } from "@/components/membership/members-directory";
import type { MemberRecord } from "@/types/membership";

export const dynamic = "force-dynamic";

export default async function MembershipPage() {
  const profile = await getCurrentProfile();
  const supabase = await createClient();

  const { data } = await supabase
    .from("members")
    .select("*")
    .eq("church_id", profile.church_id)
    .order("created_at", { ascending: false });

  const members = (data ?? []) as MemberRecord[];
  const totalCount = members.length;
  const activeCount = members.filter((m) => m.status === "active").length;
  const maleCount = members.filter((m) => m.gender === "Male").length;
  const femaleCount = members.filter((m) => m.gender === "Female").length;
  const archivedCount = members.filter((m) => m.status === "archived").length;
  const inactiveCount = Math.max(0, totalCount - activeCount - archivedCount);
  const activeRate =
    totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0;

  const canEdit =
    profile.role === "administrator" || profile.role === "secretary";

  const kpiCards = [
    {
      title: "Total Members",
      value: totalCount.toLocaleString(),
      meta: `${maleCount} Male · ${femaleCount} Female`,
      metaColor: "text-[#2E8B57]",
      icon: Users,
      iconBg: "bg-sky-50 text-sky-600",
    },
    {
      title: "Active Members",
      value: activeCount.toLocaleString(),
      meta: `${activeRate}% of congregation`,
      metaColor: "text-[#2E8B57]",
      icon: UserCheck,
      iconBg: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Inactive / Other",
      value: inactiveCount.toLocaleString(),
      meta: "Needs follow-up",
      metaColor: "text-amber-600",
      icon: UserMinus,
      iconBg: "bg-amber-50 text-amber-600",
    },
    {
      title: "Archived",
      value: archivedCount.toLocaleString(),
      meta: "Historical records",
      metaColor: "text-slate-500",
      icon: Archive,
      iconBg: "bg-slate-100 text-slate-600",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Navy Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-5 py-5 text-white shadow-md sm:px-7">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/5 blur-2xl" />
        <div className="relative z-10 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white shadow-inner backdrop-blur-xs">
              <Users className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                Church Membership
              </h2>
              <p className="mt-0.5 text-xs text-sky-100/90 sm:text-sm">
                Directory, member records, spiritual milestones, and exports
              </p>
            </div>
          </div>

          {/* Right Emerald Summary Pill */}
          <div className="flex w-full items-center justify-between gap-4 rounded-xl bg-[#2E8B57]/95 px-4 py-3 text-white shadow-md md:w-auto md:min-w-[220px]">
            <div>
              <p className="text-[11px] font-medium text-emerald-100">
                Active Membership Rate
              </p>
              <p className="text-xl font-bold leading-tight text-white">
                {activeRate}%{" "}
                <span className="text-xs font-normal text-emerald-100">
                  ({activeCount}/{totalCount})
                </span>
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15">
              <TrendingUp className="h-5 w-5 text-white" />
            </div>
          </div>
        </div>
      </section>

      {/* 4-Card KPI Row */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="flex items-center gap-3.5 rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(13,43,78,0.04)] transition-shadow hover:shadow-md"
            >
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${item.iconBg}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-500">
                  {item.title}
                </p>
                <p className="mt-0.5 text-2xl font-bold tracking-tight text-[#0D2B4E]">
                  {item.value}
                </p>
                <p className={`mt-0.5 text-[11px] font-semibold ${item.metaColor}`}>
                  {item.meta}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Members Directory Table & Toolbar */}
      <MembersDirectory members={members} canEdit={canEdit} />
    </div>
  );
}