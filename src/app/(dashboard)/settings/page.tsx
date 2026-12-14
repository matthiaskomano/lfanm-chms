import {
  ArrowLeftRight,
  Building2,
  FileCheck2,
  FileText,
  Settings,
  UserCheck,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { SettingsHub } from "@/components/settings/settings-hub";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const profile = await requireRole(["administrator"]);
  const supabase = await createClient();

  const [churchRes, settingsRes, approversRes] = await Promise.all([
    supabase
      .from("churches")
      .select(
        "id, name, branch_name, address, phone, email, website, country, logo_url"
      )
      .eq("id", profile.church_id)
      .single(),
    supabase
      .from("church_settings")
      .select(
        "report_prefix, reporting_period_label, default_template, require_signatures, default_approver_id, exchange_rate_usd_to_lrd"
      )
      .eq("church_id", profile.church_id)
      .single(),
    supabase
      .from("profiles")
      .select("id, full_name, role")
      .eq("church_id", profile.church_id)
      .eq("is_active", true)
      .in("role", ["pastor", "administrator"]),
  ]);

  const church = churchRes.data ?? {
    id: profile.church_id,
    name: "Life for All Nations Ministry",
    branch_name: "Word of Life Victory Center",
    address:
      "The Center of Testimony, Gbatu's Quarter, Ganta, Nimba County, Liberia",
    phone: null,
    email: null,
    website: null,
    country: "Liberia",
    logo_url: null,
  };

  const settings = {
    report_prefix: settingsRes.data?.report_prefix ?? "LFANM-WR",
    reporting_period_label:
      settingsRes.data?.reporting_period_label ?? "Weekly (Sunday to Saturday)",
    default_template:
      settingsRes.data?.default_template === "modern"
        ? ("modern" as const)
        : ("original" as const),
    require_signatures: settingsRes.data?.require_signatures ?? true,
    default_approver_id: settingsRes.data?.default_approver_id ?? null,
    exchange_rate_usd_to_lrd: settingsRes.data?.exchange_rate_usd_to_lrd
      ? Number(settingsRes.data.exchange_rate_usd_to_lrd)
      : null,
  };

  const approvers = approversRes.data ?? [];
  const defaultApprover = approvers.find(
    (a) => a.id === settings.default_approver_id
  );

  const kpiCards = [
    {
      title: "Report Prefix",
      value: settings.report_prefix,
      meta: settings.reporting_period_label,
      metaColor: "text-sky-600",
      icon: FileText,
      iconBg: "bg-sky-50 text-sky-600",
    },
    {
      title: "Report Template",
      value:
        settings.default_template === "modern"
          ? "Modern Layout"
          : "Original Replica",
      meta: settings.require_signatures
        ? "Digital signatures required"
        : "Signatures optional",
      metaColor: "text-[#2E8B57]",
      icon: FileCheck2,
      iconBg: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "USD to LRD Rate",
      value: settings.exchange_rate_usd_to_lrd
        ? `${settings.exchange_rate_usd_to_lrd.toLocaleString()} LRD`
        : "Not Set",
      meta: "Reference conversion rate",
      metaColor: "text-indigo-600",
      icon: ArrowLeftRight,
      iconBg: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Authorized Approvers",
      value: approvers.length.toLocaleString(),
      meta: defaultApprover
        ? `Default: ${defaultApprover.full_name}`
        : "No default approver set",
      metaColor: "text-amber-600",
      icon: UserCheck,
      iconBg: "bg-amber-50 text-amber-600",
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
              <Settings className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight text-white sm:text-2xl">
                Church Settings
              </h2>
              <p className="mt-0.5 text-xs text-sky-100/90 sm:text-sm">
                Manage church profile, branding, reporting templates, and
                financial preferences
              </p>
            </div>
          </div>

          {/* Right Emerald Church Identity Pill */}
          <div className="flex w-full items-center justify-between gap-4 rounded-xl bg-[#2E8B57]/95 px-4 py-3 text-white shadow-md md:w-auto md:min-w-[230px]">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-emerald-100">
                Active Church Profile
              </p>
              <p className="truncate text-sm font-bold leading-snug text-white">
                {church.branch_name || church.name}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-emerald-100/90">
                {church.country || "Liberia"} · {settings.report_prefix}
              </p>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15">
              <Building2 className="h-5 w-5 text-white" />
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
                <p className="mt-0.5 truncate text-lg font-bold tracking-tight text-[#0D2B4E] sm:text-xl">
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

      {/* Settings Hub */}
      <div className="min-w-0">
        <SettingsHub
          church={church}
          settings={settings}
          approvers={approvers}
        />
      </div>
    </div>
  );
}