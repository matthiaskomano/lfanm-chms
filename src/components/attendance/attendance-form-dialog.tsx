"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CalendarPlus, Loader2, Pencil } from "lucide-react";
import {
  createAttendanceAction,
  updateAttendanceAction,
} from "@/app/(dashboard)/attendance/actions";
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
import { SERVICE_PRESETS, type AttendanceRecord } from "@/types/attendance";

interface AttendanceFormDialogProps {
  mode: "create" | "edit";
  record?: AttendanceRecord;
}

export function AttendanceFormDialog({
  mode,
  record,
}: AttendanceFormDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [serviceDate, setServiceDate] = useState(
    record?.service_date ?? new Date().toISOString().slice(0, 10)
  );
  const [serviceName, setServiceName] = useState(
    record?.service_name ?? "Sunday Service"
  );
  const [men, setMen] = useState(record?.men ?? 0);
  const [women, setWomen] = useState(record?.women ?? 0);
  const [boys, setBoys] = useState(record?.boys ?? 0);
  const [girls, setGirls] = useState(record?.girls ?? 0);
  const [firstTimers, setFirstTimers] = useState(
    record?.first_time_worshippers ?? 0
  );
  const [marriedCouples, setMarriedCouples] = useState(
    record?.married_couples ?? 0
  );
  const [notes, setNotes] = useState(record?.notes ?? "");

  // Married couples are strictly excluded from Total Attendance
  const totalAttendance =
    (Number(men) || 0) +
    (Number(women) || 0) +
    (Number(boys) || 0) +
    (Number(girls) || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      service_date: serviceDate,
      service_name: serviceName,
      men,
      women,
      boys,
      girls,
      first_time_worshippers: firstTimers,
      married_couples: marriedCouples,
      notes,
    };

    const res =
      mode === "create"
        ? await createAttendanceAction(payload)
        : await updateAttendanceAction(record!.id, payload);

    setLoading(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(res.success);
    if (mode === "create") {
      setMen(0);
      setWomen(0);
      setBoys(0);
      setGirls(0);
      setFirstTimers(0);
      setMarriedCouples(0);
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
            : "border-slate-200 bg-white text-slate-700"
        )}
      >
        {mode === "create" ? (
          <>
            <CalendarPlus className="mr-2 h-4 w-4" />
            Record Attendance
          </>
        ) : (
          <>
            <Pencil className="mr-2 h-4 w-4" />
            Edit Attendance
          </>
        )}
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {mode === "create"
              ? "Record Service Attendance"
              : "Edit Service Attendance"}
          </DialogTitle>
          <DialogDescription>
            Enter attendance counts for Men, Women, Boys, and Girls. Total
            attendance is calculated automatically.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="service_date">Service Date *</Label>
              <Input
                id="service_date"
                type="date"
                required
                value={serviceDate}
                onChange={(e) => setServiceDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Service Type *</Label>
              <Select
                value={serviceName}
                onValueChange={(val) => {
                  if (val) setServiceName(val);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SERVICE_PRESETS.map((preset) => (
                    <SelectItem key={preset} value={preset}>
                      {preset}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Core 4 Attendance Categories */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Primary Attendance Categories
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="men">Men</Label>
                <Input
                  id="men"
                  type="number"
                  min={0}
                  value={men}
                  onChange={(e) => setMen(Number(e.target.value))}
                  className="bg-white"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="women">Women</Label>
                <Input
                  id="women"
                  type="number"
                  min={0}
                  value={women}
                  onChange={(e) => setWomen(Number(e.target.value))}
                  className="bg-white"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="boys">Boys</Label>
                <Input
                  id="boys"
                  type="number"
                  min={0}
                  value={boys}
                  onChange={(e) => setBoys(Number(e.target.value))}
                  className="bg-white"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="girls">Girls</Label>
                <Input
                  id="girls"
                  type="number"
                  min={0}
                  value={girls}
                  onChange={(e) => setGirls(Number(e.target.value))}
                  className="bg-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-md bg-emerald-50 border border-emerald-200 px-3 py-2">
              <span className="text-xs font-medium text-emerald-900">
                Total Attendance (Men + Women + Boys + Girls)
              </span>
              <span className="text-lg font-bold text-emerald-800">
                {totalAttendance}
              </span>
            </div>
          </div>

          {/* Additional Statistics */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="first_timers">First-Time Worshippers</Label>
              <Input
                id="first_timers"
                type="number"
                min={0}
                value={firstTimers}
                onChange={(e) => setFirstTimers(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="married_couples">Married Couples</Label>
              <Input
                id="married_couples"
                type="number"
                min={0}
                value={marriedCouples}
                onChange={(e) => setMarriedCouples(Number(e.target.value))}
              />
              <p className="text-[11px] text-slate-500">
                Recorded separately; not added to total attendance.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="notes">Attendance Notes</Label>
            <Textarea
              id="notes"
              rows={2}
              placeholder="Weather, special guests, or service observations..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
              {mode === "create" ? "Save Attendance" : "Save Changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}