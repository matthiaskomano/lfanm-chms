import React from "react";
import { NextRequest, NextResponse } from "next/server";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import { createClient } from "@/lib/supabase/server";
import { getAnalyticsBundle } from "@/lib/analytics/queries";
import { OriginalReportPdf } from "@/lib/pdf/original-report-pdf";
import type { WeeklyReportFull } from "@/types/weekly-report";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_LOGO_URL =
  "https://gowtcoifzfabkkyvuoyi.supabase.co/storage/v1/object/public/church-assets/logo.png";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("church_id, full_name, role, is_active")
    .eq("id", user.id)
    .single();

  if (
    !profile ||
    !profile.is_active ||
    (profile.role !== "administrator" && profile.role !== "pastor")
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const year = new Date().getFullYear();
  const startDate =
    request.nextUrl.searchParams.get("start") || `${year}-01-01`;
  const endDate =
    request.nextUrl.searchParams.get("end") ||
    new Date().toISOString().slice(0, 10);
  const branchParam = request.nextUrl.searchParams.get("branch");

  // Resolve target church branch (Central Admin can pick any branch; Pastors stay on their own)
  let targetChurchId = profile.church_id;
  if (
    profile.role === "administrator" &&
    branchParam &&
    branchParam !== "all"
  ) {
    targetChurchId = branchParam;
  }

  const [bundle, churchRes, latestReportRes] = await Promise.all([
    getAnalyticsBundle(targetChurchId, startDate, endDate),
    targetChurchId
      ? supabase
          .from("churches")
          .select("name, branch_name, location, logo_url")
          .eq("id", targetChurchId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    targetChurchId
      ? supabase
          .from("weekly_reports")
          .select("*")
          .eq("church_id", targetChurchId)
          .gte("service_date", startDate)
          .lte("service_date", endDate)
          .order("service_date", { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const church = churchRes.data;
  const latestReport = (latestReportRes.data ?? {}) as Record<string, unknown>;

  // Sum attendance demographics across the selected period
  const attTotals = bundle.attendance.monthly.reduce(
    (acc, m) => ({
      men: acc.men + (m.men ?? 0),
      women: acc.women + (m.women ?? 0),
      boys: acc.boys + (m.boys ?? 0),
      girls: acc.girls + (m.girls ?? 0),
      total: acc.total + (m.totalAttendance ?? 0),
      firstTimers: acc.firstTimers + (m.firstTimers ?? 0),
      couples: acc.couples + (m.marriedCouples ?? 0),
    }),
    {
      men: 0,
      women: 0,
      boys: 0,
      girls: 0,
      total: 0,
      firstTimers: 0,
      couples: 0,
    }
  );

  const fin = bundle.finance;
  const grandTotalLrd = fin.offeringsLrd + fin.tithesLrd;
  const grandTotalUsd = fin.offeringsUsd + fin.tithesUsd;

  const periodLabel =
    startDate === endDate ? startDate : `${startDate} to ${endDate}`;

  const reportPayload = {
    id: String(latestReport.id ?? `analytics-${startDate}-${endDate}`),
    church_id: targetChurchId ?? "",
    report_ref: `LIFAN-${startDate}`,
    status: "approved",
    version: 1,
    church_name: church?.name || "LIFE FOR ALL NATIONS MINISTRY",
    church_branch: church?.branch_name || "WORD OF LIFE VICTORY CENTER",
    church_address:
      church?.location ||
      "THE CENTER OF TESTIMONY, GBATU'S QUARTER\nGANTA, NIMBA COUNTY-LIBERIA",
    church_logo_url: church?.logo_url || DEFAULT_LOGO_URL,
    reporting_period:
      (typeof latestReport.reporting_period === "string" &&
      startDate === endDate
        ? latestReport.reporting_period
        : periodLabel) || periodLabel,
    service_date: endDate,
    men: attTotals.men,
    women: attTotals.women,
    boys: attTotals.boys,
    girls: attTotals.girls,
    first_time_worshippers: attTotals.firstTimers,
    married_couples: attTotals.couples,
    total_attendance: attTotals.total,
    sunday_school_teacher:
      typeof latestReport.sunday_school_teacher === "string"
        ? latestReport.sunday_school_teacher
        : "",
    preacher_name:
      typeof latestReport.preacher_name === "string"
        ? latestReport.preacher_name
        : "",
    sermon_theme:
      typeof latestReport.sermon_theme === "string"
        ? latestReport.sermon_theme
        : "",
    scripture_text:
      typeof latestReport.scripture_text === "string"
        ? latestReport.scripture_text
        : "",
    offerings: [
      {
        category_name: "Main offering",
        amount_lrd: fin.offeringsLrd,
        amount_usd: fin.offeringsUsd,
      },
      ...(fin.otherIncomeLrd > 0 || fin.otherIncomeUsd > 0
        ? [
            {
              category_name: "Other programs",
              amount_lrd: fin.otherIncomeLrd,
              amount_usd: fin.otherIncomeUsd,
            },
          ]
        : []),
    ],
    tithes: [],
    donations: [],
    expenditures: [],
    financial_summary: {
      offerings_lrd: fin.offeringsLrd,
      offerings_usd: fin.offeringsUsd,
      tithes_lrd: fin.tithesLrd,
      tithes_usd: fin.tithesUsd,
      donations_lrd: fin.donationsLrd,
      donations_usd: fin.donationsUsd,
      grand_total_lrd: grandTotalLrd,
      grand_total_usd: grandTotalUsd,
      total_income_lrd: fin.totalIncomeLrd,
      total_income_usd: fin.totalIncomeUsd,
      total_expenditure_lrd: fin.expenditureLrd,
      total_expenditure_usd: fin.expenditureUsd,
      balance_lrd: fin.balanceLrd,
      balance_usd: fin.balanceUsd,
    },
    children_dedicated_count: bundle.pastoral.dedications,
    persons_rededicated_count: bundle.pastoral.rededications,
    persons_saved_count: bundle.pastoral.salvations,
    persons_baptized_count: bundle.pastoral.baptisms,
    dedicated_names: [],
    baptized_names: [],
    received_deposited_by:
      typeof latestReport.received_deposited_by === "string"
        ? latestReport.received_deposited_by
        : "",
    received_signature:
      typeof latestReport.received_signature === "string"
        ? latestReport.received_signature
        : "",
    prepared_by_name:
      typeof latestReport.prepared_by_name === "string"
        ? latestReport.prepared_by_name
        : profile.full_name || "",
    prepared_by_profile_name: profile.full_name || "",
    prepared_signature:
      typeof latestReport.prepared_signature === "string"
        ? latestReport.prepared_signature
        : "",
    reviewed_by_profile_name: "",
    reviewed_at: null,
    comments:
      typeof latestReport.comments === "string" ? latestReport.comments : "",
    activities_during_week:
      typeof latestReport.activities_during_week === "string"
        ? latestReport.activities_during_week
        : "",
  } as unknown as WeeklyReportFull;

  const pdfDoc = React.createElement(OriginalReportPdf, {
    report: reportPayload,
  }) as unknown as React.ReactElement<DocumentProps>;
  const buffer = await renderToBuffer(pdfDoc);

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="lifan-report-${startDate}-to-${endDate}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}