import React from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { OriginalReportPdf } from "./original-report-pdf";
import { ModernReportPdf } from "./modern-report-pdf";
import type { PdfTemplateStyle, WeeklyReportFull } from "@/types/weekly-report";

export async function renderWeeklyReportPdfBuffer(
  report: WeeklyReportFull,
  template: PdfTemplateStyle
): Promise<Buffer> {
  const documentElement =
    template === "modern" ? (
      <ModernReportPdf report={report} />
    ) : (
      <OriginalReportPdf report={report} />
    );

  return await renderToBuffer(documentElement);
}