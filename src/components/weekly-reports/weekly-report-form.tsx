"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import {
  createWeeklyReportAction,
  updateWeeklyReportAction,
} from "@/app/(dashboard)/weekly-reports/actions";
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
import { Textarea } from "@/components/ui/textarea";
import { formatLRD, formatUSD, REPORT_STATUS_STYLES } from "@/lib/format";
import type {
  DonationLineItem,
  ExpenditureLineItem,
  OfferingLineItem,
  ReportFormOptions,
  TitheLineItem,
  WeeklyReportFull,
} from "@/types/weekly-report";

interface WeeklyReportFormProps {
  mode: "create" | "edit";
  options: ReportFormOptions;
  defaultPreparerName: string;
  initialReport?: WeeklyReportFull;
}

// Integer-cent addition to avoid floating-point display drift in live preview
function sumCents(values: number[]): number {
  const totalCents = values.reduce(
    (acc, v) => acc + Math.round((Number(v) || 0) * 100),
    0
  );
  return totalCents / 100;
}

export function WeeklyReportForm({
  mode,
  options,
  defaultPreparerName,
  initialReport,
}: WeeklyReportFormProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  // Section A: Report Information
  const todayStr = new Date().toISOString().slice(0, 10);
  const [serviceDate, setServiceDate] = useState(
    initialReport?.service_date ?? todayStr
  );
  const [reportingPeriod, setReportingPeriod] = useState(
    initialReport?.reporting_period ?? `Week Ending ${todayStr}`
  );

  // Section B: Attendance
  const [men, setMen] = useState(initialReport?.men ?? 0);
  const [women, setWomen] = useState(initialReport?.women ?? 0);
  const [boys, setBoys] = useState(initialReport?.boys ?? 0);
  const [girls, setGirls] = useState(initialReport?.girls ?? 0);
  const [firstTimers, setFirstTimers] = useState(
    initialReport?.first_time_worshippers ?? 0
  );
  const [marriedCouples, setMarriedCouples] = useState(
    initialReport?.married_couples ?? 0
  );

  // Section C: Message
  const [sundaySchoolTeacher, setSundaySchoolTeacher] = useState(
    initialReport?.sunday_school_teacher ?? ""
  );
  const [preacherName, setPreacherName] = useState(
    initialReport?.preacher_name ?? ""
  );
  const [sermonTheme, setSermonTheme] = useState(
    initialReport?.sermon_theme ?? ""
  );
  const [scriptureText, setScriptureText] = useState(
    initialReport?.scripture_text ?? ""
  );

  // Section D: Offerings (pre-populated from church's configured offering categories)
  const [offerings, setOfferings] = useState<OfferingLineItem[]>(() => {
    if (initialReport && initialReport.offerings.length > 0) {
      return initialReport.offerings;
    }
    if (options.offeringCategories.length > 0) {
      return options.offeringCategories.map((cat) => ({
        category_id: cat.id,
        category_name: cat.name,
        amount_lrd: 0,
        amount_usd: 0,
      }));
    }
    return [
      "Sunday School Offering",
      "Main Offering",
      "Choir",
      "Building Project",
      "Ushers",
      "Other Programs",
    ].map((name) => ({
      category_id: null,
      category_name: name,
      amount_lrd: 0,
      amount_usd: 0,
    }));
  });

  // Section E: Tithes (unlimited dynamic entries)
  const [tithes, setTithes] = useState<TitheLineItem[]>(
    initialReport?.tithes && initialReport.tithes.length > 0
      ? initialReport.tithes
      : [{ member_id: null, contributor_name: "", amount_lrd: 0, amount_usd: 0 }]
  );

  // Section F: Deduction List
  const [childrenDedicatedCount, setChildrenDedicatedCount] = useState(
    initialReport?.children_dedicated_count ?? 0
  );
  const [personsRededicatedCount, setPersonsRededicatedCount] = useState(
    initialReport?.persons_rededicated_count ?? 0
  );
  const [personsSavedCount, setPersonsSavedCount] = useState(
    initialReport?.persons_saved_count ?? 0
  );
  const [personsBaptizedCount, setPersonsBaptizedCount] = useState(
    initialReport?.persons_baptized_count ?? 0
  );
  const [dedicatedNames, setDedicatedNames] = useState<string[]>(
    initialReport?.dedicated_names?.length
      ? initialReport.dedicated_names
      : [""]
  );
  const [baptizedNames, setBaptizedNames] = useState<string[]>(
    initialReport?.baptized_names?.length ? initialReport.baptized_names : [""]
  );

  // Section G: Donations (unlimited dynamic entries)
  const [donations, setDonations] = useState<DonationLineItem[]>(
    initialReport?.donations && initialReport.donations.length > 0
      ? initialReport.donations
      : [{ donor_name: "", purpose: "", amount_lrd: 0, amount_usd: 0 }]
  );

  // Section H: Expenditure (unlimited dynamic entries)
  const [expenditures, setExpenditures] = useState<ExpenditureLineItem[]>(
    initialReport?.expenditures && initialReport.expenditures.length > 0
      ? initialReport.expenditures
      : [
          {
            item_description: "",
            quantity: 1,
            unit_cost: 0,
            total_lrd: 0,
            total_usd: 0,
          },
        ]
  );

  // Sections J, K, L: Signatures, Comments & Weekly Activities
  const [receivedDepositedBy, setReceivedDepositedBy] = useState(
    initialReport?.received_deposited_by ?? ""
  );
  const [receivedSignature, setReceivedSignature] = useState(
    initialReport?.received_signature ?? ""
  );
  const [preparedByName, setPreparedByName] = useState(
    initialReport?.prepared_by_name ?? defaultPreparerName
  );
  const [preparedSignature, setPreparedSignature] = useState(
    initialReport?.prepared_signature ?? ""
  );
  const [comments, setComments] = useState(initialReport?.comments ?? "");
  const [activitiesDuringWeek, setActivitiesDuringWeek] = useState(
    initialReport?.activities_during_week ?? ""
  );

  // Live Attendance Total (Married Couples strictly excluded)
  const totalAttendance =
    (Number(men) || 0) +
    (Number(women) || 0) +
    (Number(boys) || 0) +
    (Number(girls) || 0);

  // Live Financial Preview (Separate LRD & USD)
  const totals = useMemo(() => {
    const offeringsLrd = sumCents(offerings.map((o) => o.amount_lrd));
    const offeringsUsd = sumCents(offerings.map((o) => o.amount_usd));

    const tithesLrd = sumCents(tithes.map((t) => t.amount_lrd));
    const tithesUsd = sumCents(tithes.map((t) => t.amount_usd));

    const grandTotalLrd = sumCents([offeringsLrd, tithesLrd]);
    const grandTotalUsd = sumCents([offeringsUsd, tithesUsd]);

    const donationsLrd = sumCents(donations.map((d) => d.amount_lrd));
    const donationsUsd = sumCents(donations.map((d) => d.amount_usd));

    const totalIncomeLrd = sumCents([grandTotalLrd, donationsLrd]);
    const totalIncomeUsd = sumCents([grandTotalUsd, donationsUsd]);

    const totalExpLrd = sumCents(expenditures.map((e) => e.total_lrd));
    const totalExpUsd = sumCents(expenditures.map((e) => e.total_usd));

    const balanceLrd =
      (Math.round(totalIncomeLrd * 100) - Math.round(totalExpLrd * 100)) / 100;
    const balanceUsd =
      (Math.round(totalIncomeUsd * 100) - Math.round(totalExpUsd * 100)) / 100;

    return {
      offeringsLrd,
      offeringsUsd,
      tithesLrd,
      tithesUsd,
      grandTotalLrd,
      grandTotalUsd,
      donationsLrd,
      donationsUsd,
      totalIncomeLrd,
      totalIncomeUsd,
      totalExpLrd,
      totalExpUsd,
      balanceLrd,
      balanceUsd,
    };
  }, [offerings, tithes, donations, expenditures]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const payload = {
      reporting_period: reportingPeriod,
      service_date: serviceDate,
      men,
      women,
      boys,
      girls,
      first_time_worshippers: firstTimers,
      married_couples: marriedCouples,
      sunday_school_teacher: sundaySchoolTeacher,
      preacher_name: preacherName,
      sermon_theme: sermonTheme,
      scripture_text: scriptureText,
      children_dedicated_count: childrenDedicatedCount,
      persons_rededicated_count: personsRededicatedCount,
      persons_saved_count: personsSavedCount,
      persons_baptized_count: personsBaptizedCount,
      dedicated_names: dedicatedNames,
      baptized_names: baptizedNames,
      received_deposited_by: receivedDepositedBy,
      received_signature: receivedSignature,
      prepared_by_name: preparedByName,
      prepared_signature: preparedSignature,
      comments,
      activities_during_week: activitiesDuringWeek,
      offerings,
      tithes: tithes.filter((t) => t.contributor_name.trim().length > 0),
      donations: donations.filter((d) => d.donor_name.trim().length > 0),
      expenditures: expenditures.filter(
        (ex) => ex.item_description.trim().length > 0
      ),
    };

    const res =
      mode === "create"
        ? await createWeeklyReportAction(payload)
        : await updateWeeklyReportAction(initialReport!.id, payload);

    setSaving(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(res.success);
    if (res.id) {
      router.push(`/weekly-reports/${res.id}`);
      router.refresh();
    }
  };

  const statusBadge =
    REPORT_STATUS_STYLES[initialReport?.status ?? "draft"] ??
    REPORT_STATUS_STYLES.draft;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Rejection Notice Banner if editing a rejected report */}
      {initialReport?.status === "rejected" &&
        initialReport.rejection_reason && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <p className="font-semibold">Pastor Rejection Comment:</p>
            <p className="mt-1">{initialReport.rejection_reason}</p>
          </div>
        )}

      {/* SECTION A: REPORT INFORMATION */}
      <Card className="border-slate-200 bg-white">
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base text-slate-900">
              Section A: Report Information
            </CardTitle>
            <CardDescription>
              {options.churchName} — {options.churchBranch}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {initialReport?.report_ref && (
              <Badge variant="outline" className="font-mono text-xs">
                {initialReport.report_ref}
              </Badge>
            )}
            <Badge variant="outline" className={statusBadge.className}>
              {statusBadge.label}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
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
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="reporting_period">
              Reporting Period / Week Description *
            </Label>
            <Input
              id="reporting_period"
              required
              placeholder="e.g., Week Ending Sunday, December 13, 2026"
              value={reportingPeriod}
              onChange={(e) => setReportingPeriod(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* SECTION B: ATTENDANCE */}
      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base text-slate-900">
            Section B: Attendance
          </CardTitle>
          <CardDescription>
            Total Attendance is calculated automatically from Men, Women, Boys,
            and Girls. Married Couples are tracked separately.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="space-y-1">
              <Label htmlFor="att_men">Men</Label>
              <Input
                id="att_men"
                type="number"
                min={0}
                value={men}
                onChange={(e) => setMen(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="att_women">Women</Label>
              <Input
                id="att_women"
                type="number"
                min={0}
                value={women}
                onChange={(e) => setWomen(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="att_boys">Boys</Label>
              <Input
                id="att_boys"
                type="number"
                min={0}
                value={boys}
                onChange={(e) => setBoys(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="att_girls">Girls</Label>
              <Input
                id="att_girls"
                type="number"
                min={0}
                value={girls}
                onChange={(e) => setGirls(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="att_first">First-Timers</Label>
              <Input
                id="att_first"
                type="number"
                min={0}
                value={firstTimers}
                onChange={(e) => setFirstTimers(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="att_couples">Married Couples*</Label>
              <Input
                id="att_couples"
                type="number"
                min={0}
                value={marriedCouples}
                onChange={(e) => setMarriedCouples(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5">
            <span className="text-sm font-medium text-emerald-900">
              Total Attendance (Men + Women + Boys + Girls)
            </span>
            <span className="text-xl font-bold text-emerald-800">
              {totalAttendance}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* SECTION C: MESSAGE */}
      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base text-slate-900">
            Section C: Message
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="ss_teacher">Sunday School Teacher</Label>
            <Input
              id="ss_teacher"
              value={sundaySchoolTeacher}
              onChange={(e) => setSundaySchoolTeacher(e.target.value)}
              placeholder="Teacher's full name"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="preacher">Preacher Name</Label>
            <Input
              id="preacher"
              value={preacherName}
              onChange={(e) => setPreacherName(e.target.value)}
              placeholder="Preacher's full name"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="theme">Sermon Theme</Label>
            <Input
              id="theme"
              value={sermonTheme}
              onChange={(e) => setSermonTheme(e.target.value)}
              placeholder="Title or main theme of the message"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="scripture">Scripture Text</Label>
            <Input
              id="scripture"
              value={scriptureText}
              onChange={(e) => setScriptureText(e.target.value)}
              placeholder="e.g., Romans 8:28-39"
            />
          </div>
        </CardContent>
      </Card>

      {/* SECTION D: FINANCIAL REPORT (OFFERINGS) */}
      <Card className="border-slate-200 bg-white">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base text-slate-900">
              Section D: Financial Report (Offerings)
            </CardTitle>
            <CardDescription>
              Enter offerings separately in LRD and USD.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setOfferings((prev) => [
                ...prev,
                {
                  category_id: null,
                  category_name: "",
                  amount_lrd: 0,
                  amount_usd: 0,
                },
              ])
            }
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add Category
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {offerings.map((item, idx) => (
            <div
              key={idx}
              className="grid gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-3 sm:grid-cols-12 sm:items-end"
            >
              <div className="sm:col-span-5 space-y-1">
                <Label className="text-xs">Category</Label>
                <Input
                  value={item.category_name}
                  onChange={(e) => {
                    const next = [...offerings];
                    next[idx] = { ...next[idx], category_name: e.target.value };
                    setOfferings(next);
                  }}
                  placeholder="Offering category"
                  className="bg-white"
                />
              </div>
              <div className="sm:col-span-3 space-y-1">
                <Label className="text-xs">Amount (LRD)</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={item.amount_lrd}
                  onChange={(e) => {
                    const next = [...offerings];
                    next[idx] = {
                      ...next[idx],
                      amount_lrd: Number(e.target.value),
                    };
                    setOfferings(next);
                  }}
                  className="bg-white"
                />
              </div>
              <div className="sm:col-span-3 space-y-1">
                <Label className="text-xs">Amount (USD)</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={item.amount_usd}
                  onChange={(e) => {
                    const next = [...offerings];
                    next[idx] = {
                      ...next[idx],
                      amount_usd: Number(e.target.value),
                    };
                    setOfferings(next);
                  }}
                  className="bg-white"
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={offerings.length <= 1}
                  onClick={() =>
                    setOfferings((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white">
            <span className="font-medium">Total Offerings</span>
            <div className="flex gap-6 font-semibold">
              <span>{formatLRD(totals.offeringsLrd)}</span>
              <span>{formatUSD(totals.offeringsUsd)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SECTION E: TITHE PAYMENT */}
      <Card className="border-slate-200 bg-white">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base text-slate-900">
              Section E: Tithe Payment
            </CardTitle>
            <CardDescription>
              Select an existing church member or type a non-member contributor
              name (unlimited entries).
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setTithes((prev) => [
                ...prev,
                {
                  member_id: null,
                  contributor_name: "",
                  amount_lrd: 0,
                  amount_usd: 0,
                },
              ])
            }
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add Contributor
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {tithes.map((t, idx) => (
            <div
              key={idx}
              className="grid gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-3 sm:grid-cols-12 sm:items-end"
            >
              <div className="sm:col-span-3 space-y-1">
                <Label className="text-xs">#{idx + 1} Select Member</Label>
                <Select
                  value={t.member_id ?? "non_member"}
                  onValueChange={(val) => {
                    const next = [...tithes];
                    if (!val || val === "non_member") {
                      next[idx] = { ...next[idx], member_id: null };
                    } else {
                      const found = options.members.find((m) => m.id === val);
                      next[idx] = {
                        ...next[idx],
                        member_id: val,
                        contributor_name:
                          found?.full_name ?? next[idx].contributor_name,
                      };
                    }
                    setTithes(next);
                  }}
                >
                  <SelectTrigger className="bg-white">
                    <SelectValue placeholder="Non-member / Manual" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="non_member">
                      Non-Member / Manual Entry
                    </SelectItem>
                    {options.members.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.full_name} ({m.member_code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-3 space-y-1">
                <Label className="text-xs">Contributor Name</Label>
                <Input
                  value={t.contributor_name}
                  onChange={(e) => {
                    const next = [...tithes];
                    next[idx] = {
                      ...next[idx],
                      contributor_name: e.target.value,
                    };
                    setTithes(next);
                  }}
                  placeholder="Full name"
                  className="bg-white"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <Label className="text-xs">LRD</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={t.amount_lrd}
                  onChange={(e) => {
                    const next = [...tithes];
                    next[idx] = {
                      ...next[idx],
                      amount_lrd: Number(e.target.value),
                    };
                    setTithes(next);
                  }}
                  className="bg-white"
                />
              </div>
              <div className="sm:col-span-3 space-y-1">
                <Label className="text-xs">USD</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={t.amount_usd}
                  onChange={(e) => {
                    const next = [...tithes];
                    next[idx] = {
                      ...next[idx],
                      amount_usd: Number(e.target.value),
                    };
                    setTithes(next);
                  }}
                  className="bg-white"
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    setTithes((prev) =>
                      prev.length > 1
                        ? prev.filter((_, i) => i !== idx)
                        : [
                            {
                              member_id: null,
                              contributor_name: "",
                              amount_lrd: 0,
                              amount_usd: 0,
                            },
                          ]
                    )
                  }
                  className="text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white">
            <span className="font-medium">Total Tithes</span>
            <div className="flex gap-6 font-semibold">
              <span>{formatLRD(totals.tithesLrd)}</span>
              <span>{formatUSD(totals.tithesUsd)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SECTION F: DEDUCTION LIST */}
      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base text-slate-900">
            Section F: Deduction List (Dedications, Salvations &amp; Baptisms)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="ded_children">Children Dedicated</Label>
              <Input
                id="ded_children"
                type="number"
                min={0}
                value={childrenDedicatedCount}
                onChange={(e) =>
                  setChildrenDedicatedCount(Number(e.target.value))
                }
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ded_reded">Persons Rededicated</Label>
              <Input
                id="ded_reded"
                type="number"
                min={0}
                value={personsRededicatedCount}
                onChange={(e) =>
                  setPersonsRededicatedCount(Number(e.target.value))
                }
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ded_saved">Persons Saved</Label>
              <Input
                id="ded_saved"
                type="number"
                min={0}
                value={personsSavedCount}
                onChange={(e) => setPersonsSavedCount(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ded_bap">Persons Baptized</Label>
              <Input
                id="ded_bap"
                type="number"
                min={0}
                value={personsBaptizedCount}
                onChange={(e) =>
                  setPersonsBaptizedCount(Number(e.target.value))
                }
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Names of Children Dedicated */}
            <div className="space-y-2 rounded-lg border border-slate-100 bg-slate-50/70 p-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">
                  Names of Children Dedicated
                </Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs bg-white"
                  onClick={() => setDedicatedNames((prev) => [...prev, ""])}
                >
                  <Plus className="mr-1 h-3 w-3" />
                  Add Name
                </Button>
              </div>
              {dedicatedNames.map((name, idx) => (
                <div key={idx} className="flex gap-2">
                  <Input
                    value={name}
                    onChange={(e) => {
                      const next = [...dedicatedNames];
                      next[idx] = e.target.value;
                      setDedicatedNames(next);
                    }}
                    placeholder={`Child #${idx + 1} full name`}
                    className="bg-white"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setDedicatedNames((prev) =>
                        prev.length > 1
                          ? prev.filter((_, i) => i !== idx)
                          : [""]
                      )
                    }
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>

            {/* Names of Persons Baptized */}
            <div className="space-y-2 rounded-lg border border-slate-100 bg-slate-50/70 p-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">
                  Names of Persons Baptized
                </Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs bg-white"
                  onClick={() => setBaptizedNames((prev) => [...prev, ""])}
                >
                  <Plus className="mr-1 h-3 w-3" />
                  Add Name
                </Button>
              </div>
              {baptizedNames.map((name, idx) => (
                <div key={idx} className="flex gap-2">
                  <Input
                    value={name}
                    onChange={(e) => {
                      const next = [...baptizedNames];
                      next[idx] = e.target.value;
                      setBaptizedNames(next);
                    }}
                    placeholder={`Person #${idx + 1} full name`}
                    className="bg-white"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setBaptizedNames((prev) =>
                        prev.length > 1
                          ? prev.filter((_, i) => i !== idx)
                          : [""]
                      )
                    }
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SECTION G: DONATIONS */}
      <Card className="border-slate-200 bg-white">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base text-slate-900">
              Section G: Donations
            </CardTitle>
            <CardDescription>
              Record all special donations (unlimited entries).
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setDonations((prev) => [
                ...prev,
                { donor_name: "", purpose: "", amount_lrd: 0, amount_usd: 0 },
              ])
            }
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add Donation
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {donations.map((d, idx) => (
            <div
              key={idx}
              className="grid gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-3 sm:grid-cols-12 sm:items-end"
            >
              <div className="sm:col-span-3 space-y-1">
                <Label className="text-xs">#{idx + 1} Donor Name</Label>
                <Input
                  value={d.donor_name}
                  onChange={(e) => {
                    const next = [...donations];
                    next[idx] = { ...next[idx], donor_name: e.target.value };
                    setDonations(next);
                  }}
                  placeholder="Donor name"
                  className="bg-white"
                />
              </div>
              <div className="sm:col-span-3 space-y-1">
                <Label className="text-xs">Purpose</Label>
                <Input
                  value={d.purpose}
                  onChange={(e) => {
                    const next = [...donations];
                    next[idx] = { ...next[idx], purpose: e.target.value };
                    setDonations(next);
                  }}
                  placeholder="e.g., Building / Welfare"
                  className="bg-white"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <Label className="text-xs">LRD</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={d.amount_lrd}
                  onChange={(e) => {
                    const next = [...donations];
                    next[idx] = {
                      ...next[idx],
                      amount_lrd: Number(e.target.value),
                    };
                    setDonations(next);
                  }}
                  className="bg-white"
                />
              </div>
              <div className="sm:col-span-3 space-y-1">
                <Label className="text-xs">USD</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={d.amount_usd}
                  onChange={(e) => {
                    const next = [...donations];
                    next[idx] = {
                      ...next[idx],
                      amount_usd: Number(e.target.value),
                    };
                    setDonations(next);
                  }}
                  className="bg-white"
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    setDonations((prev) =>
                      prev.length > 1
                        ? prev.filter((_, i) => i !== idx)
                        : [
                            {
                              donor_name: "",
                              purpose: "",
                              amount_lrd: 0,
                              amount_usd: 0,
                            },
                          ]
                    )
                  }
                  className="text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white">
            <span className="font-medium">Total Donations</span>
            <div className="flex gap-6 font-semibold">
              <span>{formatLRD(totals.donationsLrd)}</span>
              <span>{formatUSD(totals.donationsUsd)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SECTION H: EXPENDITURE */}
      <Card className="border-slate-200 bg-white">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base text-slate-900">
              Section H: Expenditure
            </CardTitle>
            <CardDescription>
              Enter item description, quantity, unit cost, and total cost in LRD
              or USD (unlimited entries).
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setExpenditures((prev) => [
                ...prev,
                {
                  item_description: "",
                  quantity: 1,
                  unit_cost: 0,
                  total_lrd: 0,
                  total_usd: 0,
                },
              ])
            }
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add Expense
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {expenditures.map((ex, idx) => (
            <div
              key={idx}
              className="grid gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-3 sm:grid-cols-12 sm:items-end"
            >
              <div className="sm:col-span-4 space-y-1">
                <Label className="text-xs">#{idx + 1} Item Description</Label>
                <Input
                  value={ex.item_description}
                  onChange={(e) => {
                    const next = [...expenditures];
                    next[idx] = {
                      ...next[idx],
                      item_description: e.target.value,
                    };
                    setExpenditures(next);
                  }}
                  placeholder="e.g., Generator fuel / Supplies"
                  className="bg-white"
                />
              </div>
              <div className="sm:col-span-1 space-y-1">
                <Label className="text-xs">Qty</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={ex.quantity}
                  onChange={(e) => {
                    const qty = Number(e.target.value);
                    const next = [...expenditures];
                    next[idx] = { ...next[idx], quantity: qty };
                    setExpenditures(next);
                  }}
                  className="bg-white"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <Label className="text-xs">Unit Cost</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={ex.unit_cost}
                  onChange={(e) => {
                    const unit = Number(e.target.value);
                    const next = [...expenditures];
                    next[idx] = { ...next[idx], unit_cost: unit };
                    setExpenditures(next);
                  }}
                  className="bg-white"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Total (LRD)</Label>
                  <button
                    type="button"
                    onClick={() => {
                      const calc =
                        Math.round(ex.quantity * ex.unit_cost * 100) / 100;
                      const next = [...expenditures];
                      next[idx] = { ...next[idx], total_lrd: calc };
                      setExpenditures(next);
                    }}
                    className="text-[10px] text-emerald-700 hover:underline"
                  >
                    =Qty×Cost
                  </button>
                </div>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={ex.total_lrd}
                  onChange={(e) => {
                    const next = [...expenditures];
                    next[idx] = {
                      ...next[idx],
                      total_lrd: Number(e.target.value),
                    };
                    setExpenditures(next);
                  }}
                  className="bg-white"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Total (USD)</Label>
                  <button
                    type="button"
                    onClick={() => {
                      const calc =
                        Math.round(ex.quantity * ex.unit_cost * 100) / 100;
                      const next = [...expenditures];
                      next[idx] = { ...next[idx], total_usd: calc };
                      setExpenditures(next);
                    }}
                    className="text-[10px] text-emerald-700 hover:underline"
                  >
                    =Qty×Cost
                  </button>
                </div>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={ex.total_usd}
                  onChange={(e) => {
                    const next = [...expenditures];
                    next[idx] = {
                      ...next[idx],
                      total_usd: Number(e.target.value),
                    };
                    setExpenditures(next);
                  }}
                  className="bg-white"
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    setExpenditures((prev) =>
                      prev.length > 1
                        ? prev.filter((_, i) => i !== idx)
                        : [
                            {
                              item_description: "",
                              quantity: 1,
                              unit_cost: 0,
                              total_lrd: 0,
                              total_usd: 0,
                            },
                          ]
                    )
                  }
                  className="text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-red-950 px-4 py-2.5 text-sm text-white">
            <span className="font-medium">Total Expenditure</span>
            <div className="flex gap-6 font-semibold">
              <span>{formatLRD(totals.totalExpLrd)}</span>
              <span>{formatUSD(totals.totalExpUsd)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SECTION I: FINANCIAL SUMMARY */}
      <Card className="border-emerald-200 bg-emerald-50/40">
        <CardHeader>
          <CardTitle className="text-base text-slate-900">
            Section I: Financial Summary (Live Preview)
          </CardTitle>
          <CardDescription>
            LRD and USD are calculated separately without currency conversion.
            PostgreSQL verifies exact balances upon saving.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold text-slate-700">
                    Summary Line
                  </th>
                  <th className="px-4 py-2.5 text-right font-semibold text-slate-700">
                    LRD
                  </th>
                  <th className="px-4 py-2.5 text-right font-semibold text-slate-700">
                    USD
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-4 py-2 text-slate-700">Total Offerings</td>
                  <td className="px-4 py-2 text-right font-mono">
                    {formatLRD(totals.offeringsLrd)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {formatUSD(totals.offeringsUsd)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-slate-700">Total Tithes</td>
                  <td className="px-4 py-2 text-right font-mono">
                    {formatLRD(totals.tithesLrd)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {formatUSD(totals.tithesUsd)}
                  </td>
                </tr>
                <tr className="bg-slate-50 font-semibold">
                  <td className="px-4 py-2 text-slate-900">
                    Grand Total (Offerings + Tithes)
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {formatLRD(totals.grandTotalLrd)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {formatUSD(totals.grandTotalUsd)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-slate-700">Total Donations</td>
                  <td className="px-4 py-2 text-right font-mono">
                    {formatLRD(totals.donationsLrd)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {formatUSD(totals.donationsUsd)}
                  </td>
                </tr>
                <tr className="bg-slate-50 font-semibold">
                  <td className="px-4 py-2 text-slate-900">
                    Total Income (Offerings + Tithes + Donations)
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {formatLRD(totals.totalIncomeLrd)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {formatUSD(totals.totalIncomeUsd)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-red-700">Total Expenditure</td>
                  <td className="px-4 py-2 text-right font-mono text-red-700">
                    {formatLRD(totals.totalExpLrd)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-red-700">
                    {formatUSD(totals.totalExpUsd)}
                  </td>
                </tr>
                <tr className="bg-emerald-50 font-bold text-emerald-900">
                  <td className="px-4 py-3">
                    Balance (Total Income - Total Expenditure)
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    {formatLRD(totals.balanceLrd)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    {formatUSD(totals.balanceUsd)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* SECTIONS J & K: SIGNATURES */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base text-slate-900">
              Section J: Received / Deposited By
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="recv_by">Received / Deposited By</Label>
              <Input
                id="recv_by"
                value={receivedDepositedBy}
                onChange={(e) => setReceivedDepositedBy(e.target.value)}
                placeholder="Full name of treasurer / recipient"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="recv_sig">Signature / Verification Name</Label>
              <Input
                id="recv_sig"
                value={receivedSignature}
                onChange={(e) => setReceivedSignature(e.target.value)}
                placeholder="Typed signature or reference"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base text-slate-900">
              Section K: Report Preparation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="prep_by">Report Prepared By</Label>
              <Input
                id="prep_by"
                value={preparedByName}
                onChange={(e) => setPreparedByName(e.target.value)}
                placeholder="Church Secretary name"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prep_sig">Signature</Label>
              <Input
                id="prep_sig"
                value={preparedSignature}
                onChange={(e) => setPreparedSignature(e.target.value)}
                placeholder="Typed signature"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* SECTION L: COMMENTS & ACTIVITIES DURING THE WEEK */}
      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base text-slate-900">
            Section L: Comments &amp; Activities During the Week
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="comments">Comments</Label>
            <Textarea
              id="comments"
              rows={3}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="General observations, pastoral remarks, or administrative notes..."
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="activities">Activities During the Week</Label>
            <Textarea
              id="activities"
              rows={4}
              value={activitiesDuringWeek}
              onChange={(e) => setActivitiesDuringWeek(e.target.value)}
              placeholder="List Choir rehearsals, Prayer meetings, Evangelism, Youth/Women/Men's Ministry activities, visitations, etc."
            />
          </div>
        </CardContent>
      </Card>

      {/* Form Footer Actions */}
      <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-end gap-3 rounded-xl border border-slate-200 bg-white/95 p-4 shadow-md backdrop-blur">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={saving}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={saving}
          className="bg-slate-900 text-white hover:bg-slate-800"
        >
          {saving ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          {mode === "create" ? "Save Weekly Report" : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}