"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Megaphone, Pencil } from "lucide-react";
import {
  createAnnouncementAction,
  updateAnnouncementAction,
} from "@/app/(dashboard)/announcements/actions";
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
import type {
  AnnouncementItem,
  AnnouncementPriority,
} from "@/types/ministry";

interface AnnouncementFormDialogProps {
  mode: "create" | "edit";
  announcement?: AnnouncementItem;
}

export function AnnouncementFormDialog({
  mode,
  announcement,
}: AnnouncementFormDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const [title, setTitle] = useState(announcement?.title ?? "");
  const [body, setBody] = useState(announcement?.body ?? "");
  const [priority, setPriority] = useState<AnnouncementPriority>(
    announcement?.priority ?? "normal"
  );
  const [isPublished, setIsPublished] = useState(
    announcement?.is_published ?? true
  );
  const [notifyStaff, setNotifyStaff] = useState(mode === "create");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      title,
      body,
      priority,
      is_published: isPublished,
      notify_staff: notifyStaff,
    };

    const res =
      mode === "create"
        ? await createAnnouncementAction(payload)
        : await updateAnnouncementAction(announcement!.id, payload);

    setLoading(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(res.success);
    if (mode === "create") {
      setTitle("");
      setBody("");
      setPriority("normal");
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
            <Megaphone className="mr-2 h-4 w-4" />
            New Announcement
          </>
        ) : (
          <>
            <Pencil className="mr-1 h-3.5 w-3.5" />
            Edit
          </>
        )}
      </DialogTrigger>

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Post Church Announcement" : "Edit Announcement"}
          </DialogTitle>
          <DialogDescription>
            Share ministry updates, service notices, or administrative
            announcements with church leadership.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="ann_title">Title *</Label>
            <Input
              id="ann_title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Midweek Fasting & Prayer Schedule"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Priority</Label>
            <Select
              value={priority}
              onValueChange={(val) => {
                if (val) setPriority(val as AnnouncementPriority);
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="normal">General</SelectItem>
                <SelectItem value="important">Important</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ann_body">Announcement Details *</Label>
            <Textarea
              id="ann_body"
              required
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write the full announcement..."
            />
          </div>

          <div className="space-y-2 text-xs text-slate-700">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              Published (visible to all authorized roles)
            </label>
            {mode === "create" && (
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={notifyStaff}
                  onChange={(e) => setNotifyStaff(e.target.checked)}
                />
                Send bell notification to Administrator, Pastor &amp; Secretary
              </label>
            )}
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
              {mode === "create" ? "Post Announcement" : "Save Changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}