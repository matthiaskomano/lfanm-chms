import React from "react";
import { NextRequest, NextResponse } from "next/server";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import { createClient } from "@/lib/supabase/server";
import { getAnalyticsBundle } from "@/lib/analytics/queries";
import { AnalyticsReportPdf } from "@/lib/pdf/analytics-report-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
    .select("church_id, role, is_active")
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

  const bundle = await getAnalyticsBundle(profile.church_id, startDate, endDate);
  const pdfDoc = React.createElement(AnalyticsReportPdf, {
    data: bundle,
  }) as unknown as React.ReactElement<DocumentProps>;
  const buffer = await renderToBuffer(pdfDoc);

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="lfanm-analytics-${startDate}-to-${endDate}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}