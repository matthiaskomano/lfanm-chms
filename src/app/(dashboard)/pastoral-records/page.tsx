import {
  Baby,
  BookOpenCheck,
  Droplets,
  ScrollText,
  Sparkles,
} from "lucide-react";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getActiveMembersForFinance } from "@/lib/finance/queries";
import { PastoralRecordsHub } from "@/components/pastoral/pastoral-records-hub";
import type { PastoralRecordItem } from "@/types/ministry";

export const dynamic = "force-dynamic";

export default async function PastoralRecordsPage() {
  const profile = await getCurrentProfile();
  const supabase = await createClient();

  const [recordsRes, members] = await Promise.all([
    supabase
      .from("pastoral_records")
      .select("*")
      .eq("church_id", profile.church_id)
      .order("record_date", { ascending: false })
      .order("created_at", { ascending: false }),
    getActiveMembersForFinance(profile.church_id),
  ]);

  const records = (recordsRes.data ?? []) as PastoralRecordItem[];
  const baptisms = records.filter((r) => r.record_type === "baptism").length;
  const dedications = records.filter(
    (r) => r.record_type === "dedication"
  ).length;
  const salvations = records.filter(
    (r) => r.record_type === "salvation" || r.record_type === "new_convert"
  ).length;
  const pendingFollowups = records.filter(
    (r) => r.record_type === "followup" && r.followup_status !== "completed"
  ).length;

  const canEdit =
    profile.role === "administrator" || profile.role === "secretary";

  const kpiCards = [
    {
      title: "Baptisms",
      value: baptisms.toLocaleString(),
      meta: "Water baptisms recorded",
      metaColor: "text-sky-600",
      icon: Droplets,
      iconBg: "bg-sky-50 text-sky-600",
    },
    {
      title: "Child Dedications",
      value: dedications.toLocaleString(),
      meta: "Dedicated to the Lord",
      metaColor: "text-[#2E8B57]",
      icon: Baby,
      iconBg: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Salvations & Converts",
      value: salvations.toLocaleString(),
      meta: "New & rededicated lives",
      metaColor: "text-amber-600",
      icon: Sparkles,
      iconBg: "bg-amber-50 text-amber-500",
    },
    {
      title: "Open Follow-Ups",
      value: pendingFollowups.toLocaleString(),
      meta: "Pending pastoral care",
      metaColor: "text-rose-600",
      icon: BookOpenCheck,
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
              <ScrollText className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight text-white sm:text-2xl">
                Pastoral Records
              </h2>
              <p className="mt-0.5 text-xs text-sky-100/90 sm:text-sm">
                Baptisms, child dedications, salvations, rededications, new
                converts, and pastoral follow-ups
              </p>
            </div>
          </div>

          {/* Right Emerald Summary Pill */}
          <div className="flex w-full items-center justify-between gap-4 rounded-xl bg-[#2E8B57]/95 px-4 py-3 text-white shadow-md md:w-auto md:min-w-[220px]">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-emerald-100">
                Total Pastoral Records
              </p>
              <p className="text-xl font-bold leading-tight text-white">
                {records.length.toLocaleString()}{" "}
                <span className="text-xs font-normal text-emerald-100">
                  ({pendingFollowups} open follow-ups)
                </span>
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15">
              <BookOpenCheck className="h-5 w-5 text-white" />
            </div>
          </div>
        </div>
      </section>

      {/* 4-Card KPI Row (1-col mobile, 2-col tablet, 4-col desktop) */}
      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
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

      {/* Pastoral Records Hub */}
      <div className="min-w-0">
        <PastoralRecordsHub
          records={records}
          members={members}
          canEdit={canEdit}
        />
      </div>
    </div>
  );
}