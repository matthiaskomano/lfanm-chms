"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Archive,
  CheckCircle2,
  ClipboardCheck,
  FileClock,
  Loader2,
  Pencil,
  Send,
  XCircle,
} from "lucide-react";
import {
  amendApprovedReportAction,
  approveWeeklyReportAction,
  archiveWeeklyReportAction,
  markUnderReviewAction,
  rejectWeeklyReportAction,
  submitWeeklyReportAction,
} from "@/app/(dashboard)/weekly-reports/approval-actions";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/auth";
import type { ReportStatus } from "@/types/weekly-report";

interface ReportWorkflowBarProps {
  reportId: string;
  reportRef: string;
  status: ReportStatus;
  version: number;
  role: UserRole;
}

export function ReportWorkflowBar({
  reportId,
  reportRef,
  status,
  version,
  role,
}: ReportWorkflowBarProps) {
  const [busy, setBusy] = useState(false);

  const [approveOpen, setApproveOpen] = useState(false);
  const [approveNote, setApproveNote] = useState("");

  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const [amendOpen, setAmendOpen] = useState(false);
  const [amendReason, setAmendReason] = useState("");

  const canEditOrSubmit =
    (role === "administrator" || role === "secretary") &&
    (status === "draft" || status === "rejected");

  const canReview =
    (role === "pastor" || role === "administrator") &&
    (status === "submitted" || status === "under_review");

  const canAmend =
    (role === "pastor" || role === "administrator") && status === "approved";

  const canArchive = role === "administrator" && status !== "archived";

  const handleSubmitReport = async () => {
    setBusy(true);
    const res = await submitWeeklyReportAction(reportId);
    setBusy(false);
    if (res.error) toast.error(res.error);
    else toast.success(res.success);
  };

  const handleMarkUnderReview = async () => {
    setBusy(true);
    const res = await markUnderReviewAction(reportId);
    setBusy(false);
    if (res.error) toast.error(res.error);
    else toast.success(res.success);
  };

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await approveWeeklyReportAction(reportId, approveNote);
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(res.success);
    setApproveNote("");
    setApproveOpen(false);
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await rejectWeeklyReportAction(reportId, rejectReason);
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(res.success);
    setRejectReason("");
    setRejectOpen(false);
  };

  const handleAmend = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await amendApprovedReportAction(reportId, amendReason);
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(res.success);
    setAmendReason("");
    setAmendOpen(false);
  };

  const handleArchive = async () => {
    setBusy(true);
    const res = await archiveWeeklyReportAction(reportId);
    setBusy(false);
    if (res.error) toast.error(res.error);
    else toast.success(res.success);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Secretary / Admin: Edit & Submit */}
      {canEditOrSubmit && (
        <>
          <Link
            href={`/weekly-reports/${reportId}/edit`}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "bg-white border-slate-200"
            )}
          >
            <Pencil className="mr-1.5 h-4 w-4" />
            Edit Report
          </Link>

          <Button
            size="sm"
            disabled={busy}
            onClick={handleSubmitReport}
            className="bg-emerald-700 text-white hover:bg-emerald-800"
          >
            {busy ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-1.5 h-4 w-4" />
            )}
            {status === "rejected" ? "Resubmit to Pastor" : "Submit to Pastor"}
          </Button>
        </>
      )}

      {/* Pastor / Admin: Review, Approve & Reject */}
      {canReview && (
        <>
          {status === "submitted" && (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={handleMarkUnderReview}
              className="bg-white border-blue-200 text-blue-700 hover:bg-blue-50"
            >
              <ClipboardCheck className="mr-1.5 h-4 w-4" />
              Mark Under Review
            </Button>
          )}

          {/* Approve Dialog */}
          <Dialog open={approveOpen} onOpenChange={setApproveOpen}>
            <DialogTrigger
              className={cn(
                buttonVariants({ size: "sm" }),
                "bg-emerald-700 text-white hover:bg-emerald-800"
              )}
            >
              <CheckCircle2 className="mr-1.5 h-4 w-4" />
              Approve Report
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Approve {reportRef}</DialogTitle>
                <DialogDescription>
                  Approving locks this report against unauthorized edits and
                  includes its financial figures in official church summaries.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleApprove} className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <Label htmlFor="approve_note">
                    Pastoral Approval Note (Optional)
                  </Label>
                  <Textarea
                    id="approve_note"
                    rows={3}
                    value={approveNote}
                    onChange={(e) => setApproveNote(e.target.value)}
                    placeholder="Optional remarks..."
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setApproveOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={busy}
                    className="bg-emerald-700 text-white hover:bg-emerald-800"
                  >
                    {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Confirm Approval
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          {/* Reject Dialog */}
          <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
            <DialogTrigger
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
              )}
            >
              <XCircle className="mr-1.5 h-4 w-4" />
              Reject Report
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Return {reportRef} for Correction</DialogTitle>
                <DialogDescription>
                  Provide clear feedback so the Secretary can fix and resubmit
                  the report.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleReject} className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <Label htmlFor="reject_reason">Reason for Rejection *</Label>
                  <Textarea
                    id="reject_reason"
                    required
                    minLength={5}
                    rows={3}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="e.g., Main offering USD figure does not match deposit slip..."
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setRejectOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={busy}
                    className="bg-red-600 text-white hover:bg-red-700"
                  >
                    {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Reject &amp; Notify Secretary
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </>
      )}

      {/* Pastor / Admin: Controlled Post-Approval Amendment */}
      {canAmend && (
        <Dialog open={amendOpen} onOpenChange={setAmendOpen}>
          <DialogTrigger
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
            )}
          >
            <FileClock className="mr-1.5 h-4 w-4" />
            Amend Approved Report
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Amend Approved Report (v{version})</DialogTitle>
              <DialogDescription>
                A complete read-only snapshot of v{version} will be permanently
                preserved in Version History before reopening this report as v
                {version + 1} Draft for re-approval.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAmend} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="amend_reason">Amendment Reason *</Label>
                <Textarea
                  id="amend_reason"
                  required
                  minLength={5}
                  rows={3}
                  value={amendReason}
                  onChange={(e) => setAmendReason(e.target.value)}
                  placeholder="State why a post-approval correction is required..."
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAmendOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={busy}
                  className="bg-amber-700 text-white hover:bg-amber-800"
                >
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Preserve v{version} &amp; Open v{version + 1}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Admin: Archive */}
      {canArchive && (
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={handleArchive}
          className="text-slate-600 border-slate-200 bg-white"
        >
          <Archive className="mr-1.5 h-4 w-4" />
          Archive
        </Button>
      )}
    </div>
  );
}