"use client";

import { useState } from "react";
import { toast } from "sonner";
import { BookPlus, Loader2, Pencil } from "lucide-react";
import {
  createPastoralRecordAction,
  updatePastoralRecordAction,
} from "@/app/(dashboard)/pastoral-records/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import type { SimpleMemberOption } from "@/types/finance";
import type {
  FollowUpStatus,
  PastoralRecordItem,
  PastoralRecordType,
} from "@/types/ministry";

interface PastoralRecordDialogProps {
  mode: "create" | "edit";
  members: SimpleMemberOption[];
  record?: PastoralRecordItem;
}

export function PastoralRecordDialog({
  mode,
  members,
  record,
}: PastoralRecordDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [recordType, setRecordType] = useState<PastoralRecordType>(
    record?.record_type ?? "baptism"
  );
  const [memberId, setMemberId] = useState<string>(
    record?.member_id ?? "non_member"
  );
  const [personName, setPersonName] = useState(record?.person_name ?? "");
  const [recordDate, setRecordDate] = useState(
    record?.record_date ?? new Date().toISOString().slice(0, 10)
  );
  const [minister, setMinister] = useState(record?.minister_responsible ?? "");
  const [description, setDescription] = useState(record?.description ?? "");
  const [notes, setNotes] = useState(record?.notes ?? "");
  const [followupStatus, setFollowupStatus] = useState<FollowUpStatus>(
    record?.followup_status ?? "completed"
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      record_type: recordType,
      person_name: personName,
      member_id: memberId === "non_member" ? null : memberId,
      record_date: recordDate,
      minister_responsible: minister,
      description,
      notes,
      followup_status: followupStatus,
    };

    const res =
      mode === "create"
        ? await createPastoralRecordAction(payload)
        : await updatePastoralRecordAction(record!.id, payload);

    setLoading(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(res.success);
    if (mode === "create") {
      setPersonName("");
      setMemberId("non_member");
      setMinister("");
      setDescription("");
      setNotes("");
    }
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        className={cn(
          buttonVariants({
            variant: mode === "create" ? "default" : "outline",
            size: "sm",
          }),
          mode === "create"
            ? "bg-slate-900 text-white hover:bg-slate-800"
            : "h-8 text-xs bg-white border-slate-200"
        )}
      >
        {mode === "create" ? (
          <>
            <BookPlus className="mr-2 h-4 w-4" />
            Add Pastoral Record
          </>
        ) : (
          <>
            <Pencil className="mr-1 h-3.5 w-3.5" />
            Edit
          </>
        )}
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "New Pastoral Record" : "Edit Pastoral Record"}
          </DialogTitle>
          <DialogDescription>
            Log baptisms, child dedications, salvations, rededications, new
            converts, or pastoral follow-ups.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Record Type *</Label>
              <Select
                value={recordType}
                onValueChange={(val) => {
                  if (val) {
                    const nextType = val as PastoralRecordType;
                    setRecordType(nextType);
                    if (nextType === "followup" && mode === "create") {
                      setFollowupStatus("pending");
                    }
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="baptism">Baptism</SelectItem>
                  <SelectItem value="dedication">Child Dedication</SelectItem>
                  <SelectItem value="salvation">Salvation Decision</SelectItem>
                  <SelectItem value="rededication">Rededication</SelectItem>
                  <SelectItem value="new_convert">New Convert</SelectItem>
                  <SelectItem value="followup">Pastoral Follow-Up</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pr_date">Date *</Label>
              <Input
                id="pr_date"
                type="date"
                required
                value={recordDate}
                onChange={(e) => setRecordDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Link Church Member (Optional)</Label>
            <Select
              value={memberId}
              onValueChange={(val) => {
                if (!val) return;
                setMemberId(val);
                if (val !== "non_member") {
                  const found = members.find((m) => m.id === val);
                  if (found) setPersonName(found.full_name);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Non-member / Manual name" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="non_member">
                  Non-Member / Manual Entry
                </SelectItem>
                {members.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.full_name} ({m.member_code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pr_person">Person&apos;s Full Name *</Label>
              <Input
                id="pr_person"
                required
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                placeholder="Full name"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pr_minister">Minister Responsible</Label>
              <Input
                id="pr_minister"
                value={minister}
                onChange={(e) => setMinister(e.target.value)}
                placeholder="e.g., Senior Pastor"
              />
            </div>
          </div>

          {recordType === "followup" && (
            <div className="space-y-1.5">
              <Label>Follow-Up Status</Label>
              <Select
                value={followupStatus}
                onValueChange={(val) => {
                  if (val) setFollowupStatus(val as FollowUpStatus);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="pr_desc">Description</Label>
            <Input
              id="pr_desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Water baptism during Easter service"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pr_notes">Confidential Notes</Label>
            <Textarea
              id="pr_notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Pastoral care notes, prayer needs, or follow-up actions..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-slate-900 text-white hover:bg-slate-800"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Record
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}