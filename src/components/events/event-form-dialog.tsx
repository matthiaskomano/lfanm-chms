"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CalendarPlus, Loader2, Pencil } from "lucide-react";
import {
  createEventAction,
  updateEventAction,
} from "@/app/(dashboard)/events/actions";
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
import { DEPARTMENT_CATEGORIES } from "@/types/finance";
import { EVENT_TYPES, type ChurchEventItem } from "@/types/ministry";

interface EventFormDialogProps {
  mode: "create" | "edit";
  event?: ChurchEventItem;
}

function toDateTimeLocal(iso?: string): string {
  if (!iso) {
    const d = new Date();
    d.setMinutes(0, 0, 0);
    return d.toISOString().slice(0, 16);
  }
  return new Date(iso).toISOString().slice(0, 16);
}

export function EventFormDialog({ mode, event }: EventFormDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [title, setTitle] = useState(event?.title ?? "");
  const [eventType, setEventType] = useState(
    event?.event_type ?? "Sunday Service"
  );
  const [departmentTag, setDepartmentTag] = useState(
    event?.department_tag ?? "General"
  );
  const [eventDate, setEventDate] = useState(toDateTimeLocal(event?.event_date));
  const [location, setLocation] = useState(
    event?.location ?? "Word of Life Victory Center, Ganta"
  );
  const [description, setDescription] = useState(event?.description ?? "");
  const [attendanceCount, setAttendanceCount] = useState(
    event?.attendance_count ?? 0
  );
  const [notifyStaff, setNotifyStaff] = useState(mode === "create");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      title,
      event_type: eventType,
      department_tag: departmentTag,
      event_date: eventDate,
      location,
      description,
      attendance_count: attendanceCount,
      notify_staff: notifyStaff,
    };

    const res =
      mode === "create"
        ? await createEventAction(payload)
        : await updateEventAction(event!.id, payload);

    setLoading(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(res.success);
    if (mode === "create") {
      setTitle("");
      setDescription("");
      setAttendanceCount(0);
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
            <CalendarPlus className="mr-2 h-4 w-4" />
            Create Event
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
            {mode === "create" ? "Schedule Church Event" : "Edit Church Event"}
          </DialogTitle>
          <DialogDescription>
            Record church services, conferences, revivals, anniversaries, and
            departmental activities.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="ev_title">Event Title *</Label>
            <Input
              id="ev_title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Annual Youth Revival Conference"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Event Category *</Label>
              <Select
                value={eventType}
                onValueChange={(val) => {
                  if (val) setEventType(val);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Department Tag</Label>
              <Select
                value={departmentTag}
                onValueChange={(val) => {
                  if (val) setDepartmentTag(val);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENT_CATEGORIES.map((dep) => (
                    <SelectItem key={dep} value={dep}>
                      {dep}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ev_date">Date &amp; Time *</Label>
              <Input
                id="ev_date"
                type="datetime-local"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ev_att">Recorded Attendance</Label>
              <Input
                id="ev_att"
                type="number"
                min={0}
                value={attendanceCount}
                onChange={(e) => setAttendanceCount(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ev_location">Location</Label>
            <Input
              id="ev_location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Venue or church sanctuary"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ev_desc">Description</Label>
            <Textarea
              id="ev_desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Program schedule, guest speakers, or notes..."
            />
          </div>

          {mode === "create" && (
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={notifyStaff}
                onChange={(e) => setNotifyStaff(e.target.checked)}
              />
              Send internal notification to Pastor &amp; Staff
            </label>
          )}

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
              {mode === "create" ? "Save Event" : "Save Changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}