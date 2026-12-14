import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  getChurchDefaultPdfTemplate,
  getWeeklyReportById,
  getWeeklyReportVersionSnapshot,
} from "@/lib/weekly-reports/queries";
import { renderWeeklyReportPdfBuffer } from "@/lib/pdf/render-report-pdf";
import type { PdfTemplateStyle } from "@/types/weekly-report";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, church_id, role, is_active")
    .eq("id", user.id)
    .single();

  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const searchParams = request.nextUrl.searchParams;
  const templateParam = searchParams.get("template");
  const versionId = searchParams.get("versionId");
  const isDownload = searchParams.get("download") === "1";

  const template: PdfTemplateStyle =
    templateParam === "modern" || templateParam === "original"
      ? templateParam
      : await getChurchDefaultPdfTemplate(profile.church_id);

  const report = versionId
    ? await getWeeklyReportVersionSnapshot(profile.church_id, id, versionId)
    : await getWeeklyReportById(profile.church_id, id);

  if (!report) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }

  const pdfBuffer = await renderWeeklyReportPdfBuffer(report, template);
  const safeRef = report.report_ref.replace(/[^a-zA-Z0-9_-]/g, "_");
  const fileName = `${safeRef}-v${report.version}-${template}.pdf`;

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${
        isDownload ? "attachment" : "inline"
      }; filename="${fileName}"`,
      "Cache-Control": "private, no-store",
    },
  });
}