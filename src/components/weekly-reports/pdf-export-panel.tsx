"use client";

import { useRef, useState } from "react";
import { Download, Eye, FileText, Printer } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { PdfTemplateStyle, ReportStatus } from "@/types/weekly-report";

interface PdfExportPanelProps {
  reportId: string;
  reportRef: string;
  status: ReportStatus;
  version: number;
  defaultTemplate: PdfTemplateStyle;
}

export function PdfExportPanel({
  reportId,
  reportRef,
  status,
  version,
  defaultTemplate,
}: PdfExportPanelProps) {
  const [template, setTemplate] = useState<PdfTemplateStyle>(defaultTemplate);
  const [previewOpen, setPreviewOpen] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const previewUrl = `/api/weekly-reports/${reportId}/pdf?template=${template}&v=${version}`;
  const downloadUrl = `/api/weekly-reports/${reportId}/pdf?template=${template}&download=1&v=${version}`;

  const handlePrint = () => {
    const win = window.open(previewUrl, "_blank", "noopener,noreferrer");
    if (win) {
      win.addEventListener("load", () => {
        win.focus();
        win.print();
      });
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2.5">
        <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
          <FileText className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {status === "approved"
              ? "Official 3-Page PDF Report Ready"
              : "Draft PDF Preview"}
          </p>
          <p className="text-xs text-slate-500">
            {status === "approved"
              ? "Choose Original Church Form or Modern Executive template to preview, print, or download."
              : "Unapproved reports include a draft watermark until approved by the Pastor."}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={template}
          onValueChange={(val) => {
            if (val === "original" || val === "modern") {
              setTemplate(val);
            }
          }}
        >
          <SelectTrigger className="w-48 h-9 text-xs bg-white">
            <SelectValue placeholder="Select PDF Template" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="original">Original 3-Page Form</SelectItem>
            <SelectItem value="modern">Modern Professional</SelectItem>
          </SelectContent>
        </Select>

        {/* Live PDF Preview Dialog */}
        <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
          <DialogTrigger
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "h-9 bg-white border-slate-200"
            )}
          >
            <Eye className="mr-1.5 h-4 w-4" />
            Preview PDF
          </DialogTrigger>
          <DialogContent className="sm:max-w-5xl h-[90vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>
                PDF Preview — {reportRef} (
                {template === "original" ? "Original Form" : "Modern"})
              </DialogTitle>
              <DialogDescription>
                Generated directly from saved PostgreSQL records.
              </DialogDescription>
            </DialogHeader>
            <div className="flex-1 min-h-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100">
              <iframe
                ref={iframeRef}
                src={previewUrl}
                title={`PDF Preview ${reportRef}`}
                className="h-full w-full"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={handlePrint}>
                <Printer className="mr-1.5 h-4 w-4" />
                Print
              </Button>
              <a
                href={downloadUrl}
                className={cn(
                  buttonVariants({ size: "sm" }),
                  "bg-slate-900 text-white hover:bg-slate-800"
                )}
              >
                <Download className="mr-1.5 h-4 w-4" />
                Download PDF
              </a>
            </div>
          </DialogContent>
        </Dialog>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handlePrint}
          className="h-9 bg-white border-slate-200"
        >
          <Printer className="mr-1.5 h-4 w-4" />
          Print
        </Button>

        <a
          href={downloadUrl}
          className={cn(
            buttonVariants({ size: "sm" }),
            "h-9 bg-slate-900 text-white hover:bg-slate-800"
          )}
        >
          <Download className="mr-1.5 h-4 w-4" />
          Download PDF
        </a>
      </div>
    </div>
  );
}