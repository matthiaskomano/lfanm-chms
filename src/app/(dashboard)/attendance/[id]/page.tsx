import Link from "next/link";
import { notFound } from "next/navigation";
import { format, parseISO } from "date-fns";
import { ArrowLeft } from "lucide-react";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AttendanceFormDialog } from "@/components/attendance/attendance-form-dialog";
import { MemberCheckInPanel } from "@/components/attendance/member-checkin-panel";
import { VisitorsPanel } from "@/components/attendance/visitors-panel";
import type {
  AttendanceRecord,
  AttendanceVisitor,
  CheckInMemberItem,
} from "@/types/attendance";

export const dynamic = "force-dynamic";

export default async function AttendanceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getCurrentProfile();
  const supabase = await createClient();

  const [recordRes, membersRes, entriesRes, visitorsRes] = await Promise.all([
    supabase
      .from("attendance_records")
      .select("*")
      .eq("id", id)
      .eq("church_id", profile.church_id)
      .single(),
    supabase
      .from("members")
      .select("id, member_code, first_name, last_name, gender, phone")
      .eq("church_id", profile.church_id)
      .eq("status", "active")
      .order("last_name", { ascending: true }),
    supabase
      .from("attendance_entries")
      .select("member_id")
      .eq("attendance_record_id", id)
      .eq("church_id", profile.church_id)
      .eq("present", true),
    supabase
      .from("attendance_visitors")
      .select("*")
      .eq("attendance_record_id", id)
      .eq("church_id", profile.church_id)
      .order("created_at", { ascending: false }),
  ]);

  if (recordRes.error || !recordRes.data) {
    notFound();
  }

  const record = recordRes.data as AttendanceRecord;
  const members = (membersRes.data ?? []) as CheckInMemberItem[];
  const presentIds = (entriesRes.data ?? []).map((e) => e.member_id as string);
  const visitors = (visitorsRes.data ?? []) as AttendanceVisitor[];

  const canEdit =
    profile.role === "administrator" || profile.role === "secretary";

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/attendance"
          className="inline-flex items-center text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
          Back to Attendance Management
        </Link>
      </div>

      {/* Header Summary Card */}
      <Card className="border-slate-200 bg-white">
        <CardContent className="p-6 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900">
                  {record.service_name}
                </h1>
                <Badge className="bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Total: {record.total_attendance}
                </Badge>
              </div>
              <p className="text-sm text-slate-500">
                {format(parseISO(record.service_date), "EEEE, MMMM d, yyyy")}
              </p>
            </div>
            {canEdit && <AttendanceFormDialog mode="edit" record={record} />}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "Men", val: record.men },
              { label: "Women", val: record.women },
              { label: "Boys", val: record.boys },
              { label: "Girls", val: record.girls },
              { label: "First-Timers", val: record.first_time_worshippers },
              { label: "Married Couples*", val: record.married_couples },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-center"
              >
                <p className="text-xs text-slate-500">{item.label}</p>
                <p className="text-xl font-bold text-slate-900">{item.val}</p>
              </div>
            ))}
          </div>

          {record.notes && (
            <p className="text-sm text-slate-600 border-t border-slate-100 pt-3">
              <span className="font-medium text-slate-800">Notes: </span>
              {record.notes}
            </p>
          )}
          <p className="text-[11px] text-slate-400">
            *Married Couples are recorded as an additional statistic and are not
            added again to Total Attendance.
          </p>
        </CardContent>
      </Card>

      {/* Individual Member Check-In & Visitors Tabs */}
      <Tabs defaultValue="checkin" className="space-y-4">
        <TabsList className="bg-white border border-slate-200">
          <TabsTrigger value="checkin">
            Individual Member Check-In ({presentIds.length})
          </TabsTrigger>
          <TabsTrigger value="visitors">
            First-Time Worshippers ({visitors.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="checkin">
          <MemberCheckInPanel
            attendanceRecordId={record.id}
            members={members}
            initialPresentIds={presentIds}
            canEdit={canEdit}
          />
        </TabsContent>

        <TabsContent value="visitors">
          <VisitorsPanel
            attendanceRecordId={record.id}
            visitors={visitors}
            canEdit={canEdit}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}