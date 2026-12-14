"use client";

import { useState } from "react";
import { toast } from "sonner";
import { BookOpenCheck, Loader2 } from "lucide-react";
import { recordMemberMilestoneAction } from "@/app/(dashboard)/membership/actions";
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

interface RecordMilestoneDialogProps {
  memberId: string;
  memberName: string;
}

export function RecordMilestoneDialog({
  memberId,
  memberName,
}: RecordMilestoneDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recordType, setRecordType] = useState<
    "baptism" | "dedication" | "rededication"
  >("baptism");
  const [recordDate, setRecordDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [minister, setMinister] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await recordMemberMilestoneAction({
      member_id: memberId,
      person_name: memberName,
      record_type: recordType,
      record_date: recordDate,
      minister_responsible: minister,
      description,
      notes,
    });
    setLoading(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(res.success);
    setMinister("");
    setDescription("");
    setNotes("");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
        )}
      >
        <BookOpenCheck className="mr-2 h-4 w-4" />
        Record Milestone
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record Pastoral Milestone</DialogTitle>
          <DialogDescription>
            Log baptism, dedication, or rededication for {memberName}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label>Milestone Type</Label>
            <Select
              value={recordType}
              onValueChange={(val) => {
                if (val)
                  setRecordType(
                    val as "baptism" | "dedication" | "rededication"
                  );
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="baptism">Baptism</SelectItem>
                <SelectItem value="dedication">Child Dedication</SelectItem>
                <SelectItem value="rededication">Rededication</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="milestone_date">Date</Label>
            <Input
              id="milestone_date"
              type="date"
              required
              value={recordDate}
              onChange={(e) => setRecordDate(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="minister">Officiating Minister</Label>
            <Input
              id="minister"
              placeholder="e.g., Rev. / Pastor name"
              value={minister}
              onChange={(e) => setMinister(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="milestone_desc">Description</Label>
            <Input
              id="milestone_desc"
              placeholder="e.g., Water baptism during Sunday service"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="milestone_notes">Notes</Label>
            <Textarea
              id="milestone_notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2">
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