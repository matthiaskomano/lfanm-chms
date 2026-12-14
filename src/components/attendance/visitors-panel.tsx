"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, UserPlus } from "lucide-react";
import {
  addVisitorAction,
  updateVisitorStatusAction,
} from "@/app/(dashboard)/attendance/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  VISITOR_STATUS_STYLES,
  type AttendanceVisitor,
  type VisitorFollowUpStatus,
} from "@/types/attendance";

interface VisitorsPanelProps {
  attendanceRecordId: string;
  visitors: AttendanceVisitor[];
  canEdit: boolean;
}

export function VisitorsPanel({
  attendanceRecordId,
  visitors,
  canEdit,
}: VisitorsPanelProps) {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [invitedBy, setInvitedBy] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleAddVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await addVisitorAction({
      attendance_record_id: attendanceRecordId,
      full_name: fullName,
      phone,
      address,
      invited_by: invitedBy,
      notes,
    });
    setSubmitting(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(res.success);
    setFullName("");
    setPhone("");
    setAddress("");
    setInvitedBy("");
    setNotes("");
  };

  const handleStatusChange = async (
    visitorId: string,
    status: VisitorFollowUpStatus
  ) => {
    const res = await updateVisitorStatusAction(
      visitorId,
      attendanceRecordId,
      status
    );
    if (res.error) toast.error(res.error);
    else toast.success(res.success);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {canEdit && (
        <Card className="border-slate-200 bg-white lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base text-slate-900">
              Add First-Time Worshipper
            </CardTitle>
            <CardDescription>
              Capture visitor contact details for pastoral follow-up
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddVisitor} className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="v_name">Full Name *</Label>
                <Input
                  id="v_name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Visitor's full name"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="v_phone">Phone Number</Label>
                <Input
                  id="v_phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+231 ..."
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="v_address">Address / Community</Label>
                <Input
                  id="v_address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Quarter / Town"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="v_invited">Invited By</Label>
                <Input
                  id="v_invited"
                  value={invitedBy}
                  onChange={(e) => setInvitedBy(e.target.value)}
                  placeholder="Member name or outreach"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="v_notes">Notes</Label>
                <Input
                  id="v_notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Prayer request or remarks"
                />
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full bg-slate-900 text-white hover:bg-slate-800"
              >
                {submitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="mr-2 h-4 w-4" />
                )}
                Add Visitor
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card
        className={
          canEdit
            ? "border-slate-200 bg-white lg:col-span-2"
            : "border-slate-200 bg-white lg:col-span-3"
        }
      >
        <CardHeader>
          <CardTitle className="text-base text-slate-900">
            Recorded First-Time Worshippers ({visitors.length})
          </CardTitle>
          <CardDescription>
            Visitors logged for this service and their follow-up status
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100">
          {visitors.length === 0 ? (
            <p className="text-sm text-slate-500">
              No individual first-time worshippers recorded for this service yet.
            </p>
          ) : (
            visitors.map((v) => {
              const badge = VISITOR_STATUS_STYLES[v.follow_up_status];
              return (
                <div
                  key={v.id}
                  className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-0.5">
                    <p className="font-medium text-slate-900">{v.full_name}</p>
                    <p className="text-xs text-slate-600">
                      {v.phone || "No phone"} · {v.address || "No address"}
                    </p>
                    {v.invited_by && (
                      <p className="text-xs text-slate-500">
                        Invited by: {v.invited_by}
                      </p>
                    )}
                    {v.notes && (
                      <p className="text-xs text-slate-500">{v.notes}</p>
                    )}
                  </div>

                  <div>
                    {canEdit ? (
                      <Select
                        value={v.follow_up_status}
                        onValueChange={(val) => {
                          if (val)
                            handleStatusChange(
                              v.id,
                              val as VisitorFollowUpStatus
                            );
                        }}
                      >
                        <SelectTrigger className="w-36 h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="contacted">Contacted</SelectItem>
                          <SelectItem value="visited">Visited</SelectItem>
                          <SelectItem value="joined">Joined</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge variant="outline" className={badge.className}>
                        {badge.label}
                      </Badge>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}