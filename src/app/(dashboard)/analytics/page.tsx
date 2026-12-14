import { format, parseISO } from "date-fns";
import { BarChart3, CalendarRange } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getAnalyticsBundle } from "@/lib/analytics/queries";
import { AnalyticsHub } from "@/components/analytics/analytics-hub";

export const dynamic = "force-dynamic";

function formatShortDate(value: string) {
  try {
    return format(parseISO(value), "MMM d, yyyy");
  } catch {
    return value;
  }
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ start?: string; end?: string }>;
}) {
  const profile = await requireRole(["administrator", "pastor"]);
  const sp = await searchParams;

  const year = new Date().getFullYear();
  const startDate = sp.start || `${year}-01-01`;
  const endDate = sp.end || new Date().toISOString().slice(0, 10);

  const bundle = await getAnalyticsBundle(
    profile.church_id,
    startDate,
    endDate
  );

  return (
    <div className="space-y-5">
      {/* Navy Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-4 py-5 text-white shadow-md sm:px-7">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/5 blur-2xl" />
        <div className="relative z-10 flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white shadow-inner backdrop-blur-xs sm:h-14 sm:w-14">
              <BarChart3 className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight text-white sm:text-2xl">
                Reports &amp; Analytics
              </h2>
              <p className="mt-0.5 text-xs text-sky-100/90 sm:text-sm">
                Central reporting center for membership, attendance, finances,
                and pastoral milestones
              </p>
            </div>
          </div>

          {/* Right Emerald Reporting Period Pill */}
          <div className="flex w-full items-center justify-between gap-4 rounded-xl bg-[#2E8B57]/95 px-4 py-3 text-white shadow-md md:w-auto md:min-w-[240px]">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-emerald-100">
                Reporting Window
              </p>
              <p className="truncate text-sm font-bold leading-snug text-white">
                {formatShortDate(startDate)} – {formatShortDate(endDate)}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15">
              <CalendarRange className="h-5 w-5 text-white" />
            </div>
          </div>
        </div>
      </section>

      {/* Analytics Hub */}
      <div className="min-w-0">
        <AnalyticsHub data={bundle} />
      </div>
    </div>
  );
}