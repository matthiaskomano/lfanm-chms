import Link from "next/link";
import { notFound } from "next/navigation";
import { format, parseISO } from "date-fns";
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  FileText,
  Globe,
  History,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  Sparkles,
  User,
} from "lucide-react";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MemberProfileActions } from "@/components/membership/member-profile-actions";
import {
  MEMBERSHIP_STATUS_STYLES,
  type MemberMilestoneItem,
  type MemberRecord,
  type MembershipHistoryItem,
} from "@/types/membership";

export const dynamic = "force-dynamic";

export default async function MemberProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getCurrentProfile();
  const supabase = await createClient();

  const [memberRes, milestonesRes, historyRes] = await Promise.all([
    supabase
      .from("members")
      .select("*")
      .eq("id", id)
      .eq("church_id", profile.church_id)
      .single(),
    supabase
      .from("pastoral_records")
      .select(
        "id, record_type, record_date, minister_responsible, description, notes"
      )
      .eq("member_id", id)
      .eq("church_id", profile.church_id)
      .order("record_date", { ascending: false }),
    supabase
      .from("membership_history")
      .select("id, event_type, description, created_at, profiles(full_name)")
      .eq("member_id", id)
      .eq("church_id", profile.church_id)
      .order("created_at", { ascending: false }),
  ]);

  if (memberRes.error || !memberRes.data) {
    notFound();
  }

  const member = memberRes.data as MemberRecord;
  const milestones = (milestonesRes.data ?? []) as MemberMilestoneItem[];

  const rawHistory = (historyRes.data ?? []) as Array<{
    id: string;
    event_type: string;
    description: string;
    created_at: string;
    profiles?: { full_name: string } | Array<{ full_name: string }> | null;
  }>;

  const history: MembershipHistoryItem[] = rawHistory.map((h) => {
    const prof = Array.isArray(h.profiles) ? h.profiles[0] : h.profiles;
    return {
      id: h.id,
      event_type: h.event_type,
      description: h.description,
      created_at: h.created_at,
      recorded_by_name: prof?.full_name ?? "System",
    };
  });

  // Generate 1-hour signed URL for private member photograph
  let signedPhotoUrl: string | null = null;
  if (member.photo_url) {
    const { data: signed } = await supabase.storage
      .from("member-photos")
      .createSignedUrl(member.photo_url, 3600);
    signedPhotoUrl = signed?.signedUrl ?? null;
  }

  const statusBadge = MEMBERSHIP_STATUS_STYLES[member.status];
  const canEdit =
    profile.role === "administrator" || profile.role === "secretary";
  const fullName = [member.first_name, member.middle_name, member.last_name]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="space-y-5">
      {/* Back Navigation */}
      <div>
        <Link
          href="/membership"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-[#0D2B4E] shadow-2xs transition-colors hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#2E8B57]" />
          Back to Membership Directory
        </Link>
      </div>

      {/* Navy Profile Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-5 py-6 text-white shadow-md sm:px-7">
        <div className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-white/5 blur-2xl" />
        <div className="relative z-10 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            {signedPhotoUrl ? (
              <img
                src={signedPhotoUrl}
                alt={fullName}
                className="h-20 w-20 shrink-0 rounded-full border-2 border-white/40 object-cover shadow-lg sm:h-24 sm:w-24"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-white/30 bg-white/15 text-white shadow-inner backdrop-blur-xs sm:h-24 sm:w-24">
                <User className="h-9 w-9" />
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                  {fullName}
                </h1>
                <Badge
                  variant="outline"
                  className={`${statusBadge.className} border-white/20 shadow-2xs`}
                >
                  {statusBadge.label}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-sky-100/90">
                <span className="rounded-md bg-white/15 px-2 py-0.5 font-mono font-semibold text-white">
                  {member.member_code}
                </span>
                <span>·</span>
                <span>{member.gender ?? "Unspecified"}</span>
                <span>·</span>
                <span>{member.marital_status || "Marital status not set"}</span>
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1 text-xs text-sky-100">
                {member.phone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-emerald-300" />
                    {member.phone}
                  </span>
                )}
                {member.email && (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-emerald-300" />
                    {member.email}
                  </span>
                )}
                {member.date_joined && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-emerald-300" />
                    Joined {format(parseISO(member.date_joined), "MMM d, yyyy")}
                  </span>
                )}
              </div>
            </div>
          </div>

          {canEdit && (
            <div className="shrink-0 rounded-xl bg-white/10 p-2 backdrop-blur-xs">
              <MemberProfileActions member={member} />
            </div>
          )}
        </div>
      </section>

      {/* Details, Milestones & History Tabs */}
      <Tabs defaultValue="details" className="space-y-4">
        <TabsList className="h-auto flex-wrap gap-1 rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-[0_2px_8px_rgba(13,43,78,0.04)]">
          <TabsTrigger
            value="details"
            className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-600 data-[state=active]:bg-[#2E8B57] data-[state=active]:text-white"
          >
            Personal Details
          </TabsTrigger>
          <TabsTrigger
            value="milestones"
            className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-600 data-[state=active]:bg-[#2E8B57] data-[state=active]:text-white"
          >
            Pastoral Milestones ({milestones.length})
          </TabsTrigger>
          <TabsTrigger
            value="history"
            className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-600 data-[state=active]:bg-[#2E8B57] data-[state=active]:text-white"
          >
            Membership History ({history.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="details">
          <Card className="border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(13,43,78,0.04)]">
            <CardHeader className="border-b border-slate-100 pb-4">
              <CardTitle className="text-base font-bold text-[#0D2B4E]">
                Member Information
              </CardTitle>
              <CardDescription>
                Personal, contact, and emergency details on file
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 pt-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                  <Calendar className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Date of Birth
                  </p>
                  <p className="mt-0.5 font-semibold text-[#0D2B4E]">
                    {member.date_of_birth
                      ? format(parseISO(member.date_of_birth), "MMM d, yyyy")
                      : "—"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <Briefcase className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Occupation
                  </p>
                  <p className="mt-0.5 font-semibold text-[#0D2B4E]">
                    {member.occupation || "—"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#2E8B57]">
                  <Globe className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Country</p>
                  <p className="mt-0.5 font-semibold text-[#0D2B4E]">
                    {member.country || "Liberia"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 sm:col-span-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Residential Address
                  </p>
                  <p className="mt-0.5 font-semibold text-[#0D2B4E]">
                    {member.residential_address || "—"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                  <ShieldAlert className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Emergency Contact
                  </p>
                  <p className="mt-0.5 font-semibold text-[#0D2B4E]">
                    {member.emergency_contact || "—"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 sm:col-span-2 lg:col-span-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-200/70 text-slate-600">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-500">
                    Additional Notes
                  </p>
                  <p className="mt-0.5 whitespace-pre-wrap text-slate-700">
                    {member.notes || "No additional notes."}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="milestones">
          <Card className="border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(13,43,78,0.04)]">
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <CardTitle className="text-base font-bold text-[#0D2B4E]">
                  Baptism, Dedication &amp; Rededication Records
                </CardTitle>
                <CardDescription>
                  Linked spiritual milestones stored in Pastoral Records
                </CardDescription>
              </div>
              <Sparkles className="h-4 w-4 text-[#2E8B57]" />
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 pt-2">
              {milestones.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  No spiritual milestones recorded for this member yet.
                </p>
              ) : (
                milestones.map((m) => (
                  <div key={m.id} className="space-y-1.5 py-4">
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        variant="outline"
                        className="border-emerald-200 bg-emerald-50 font-semibold capitalize text-[#186043]"
                      >
                        {m.record_type.replace("_", " ")}
                      </Badge>
                      <span className="text-xs font-medium text-slate-500">
                        {format(parseISO(m.record_date), "MMM d, yyyy")}
                      </span>
                    </div>
                    {m.description && (
                      <p className="text-sm font-semibold text-[#0D2B4E]">
                        {m.description}
                      </p>
                    )}
                    {m.minister_responsible && (
                      <p className="text-xs text-slate-600">
                        Minister: {m.minister_responsible}
                      </p>
                    )}
                    {m.notes && (
                      <p className="text-xs text-slate-500">{m.notes}</p>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card className="border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(13,43,78,0.04)]">
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <CardTitle className="text-base font-bold text-[#0D2B4E]">
                  Membership History
                </CardTitle>
                <CardDescription>
                  Chronological log of registration, updates, and milestones
                </CardDescription>
              </div>
              <History className="h-4 w-4 text-slate-400" />
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 pt-2">
              {history.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  No history entries recorded yet.
                </p>
              ) : (
                history.map((h) => (
                  <div
                    key={h.id}
                    className="flex flex-col gap-1.5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant="outline"
                          className="border-slate-200 bg-slate-50 font-mono text-[11px] text-[#0D2B4E]"
                        >
                          {h.event_type}
                        </Badge>
                        <span className="text-sm font-medium text-slate-800">
                          {h.description}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Recorded by {h.recorded_by_name}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-slate-400">
                      {format(parseISO(h.created_at), "MMM d, yyyy h:mm a")}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}