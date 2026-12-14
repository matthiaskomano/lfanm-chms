"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Building2, Loader2, Save, ShieldCheck } from "lucide-react";
import {
  updateChurchProfileAction,
  updateChurchSettingsAction,
} from "@/app/(dashboard)/settings/actions";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface SettingsHubProps {
  church: {
    id: string;
    name: string;
    branch_name: string | null;
    address: string | null;
    phone: string | null;
    email: string | null;
    website: string | null;
    country: string | null;
    logo_url: string | null;
  };
  settings: {
    report_prefix: string;
    reporting_period_label: string;
    default_template: "original" | "modern";
    require_signatures: boolean;
    default_approver_id: string | null;
    exchange_rate_usd_to_lrd: number | null;
  };
  approvers: Array<{ id: string; full_name: string; role: string }>;
}

export function SettingsHub({ church, settings, approvers }: SettingsHubProps) {
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);

  const [reportPrefix, setReportPrefix] = useState(settings.report_prefix);
  const [periodLabel, setPeriodLabel] = useState(
    settings.reporting_period_label
  );
  const [defaultTemplate, setDefaultTemplate] = useState<"original" | "modern">(
    settings.default_template
  );
  const [requireSignatures, setRequireSignatures] = useState(
    settings.require_signatures
  );
  const [defaultApproverId, setDefaultApproverId] = useState<string>(
    settings.default_approver_id ?? "none"
  );
  const [exchangeRate, setExchangeRate] = useState<string>(
    settings.exchange_rate_usd_to_lrd
      ? String(settings.exchange_rate_usd_to_lrd)
      : ""
  );

  const handleSaveProfile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingProfile(true);
    const formData = new FormData(e.currentTarget);
    const res = await updateChurchProfileAction(formData);
    setSavingProfile(false);

    if (res.error) toast.error(res.error);
    else toast.success(res.success);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    const res = await updateChurchSettingsAction({
      report_prefix: reportPrefix,
      reporting_period_label: periodLabel,
      default_template: defaultTemplate,
      require_signatures: requireSignatures,
      default_approver_id:
        defaultApproverId === "none" ? null : defaultApproverId,
      exchange_rate_usd_to_lrd: exchangeRate ? Number(exchangeRate) : null,
    });
    setSavingConfig(false);

    if (res.error) toast.error(res.error);
    else toast.success(res.success);
  };

  return (
    <Tabs defaultValue="profile" className="space-y-4">
      <TabsList className="bg-white border border-slate-200">
        <TabsTrigger value="profile">Church Profile &amp; Branding</TabsTrigger>
        <TabsTrigger value="reporting">Reporting &amp; Finance</TabsTrigger>
        <TabsTrigger value="users">Access &amp; Roles</TabsTrigger>
      </TabsList>

      {/* TAB 1: CHURCH PROFILE */}
      <TabsContent value="profile">
        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base">Church Profile &amp; Logo</CardTitle>
            <CardDescription>
              Displayed on dashboards and official 3-page PDF weekly reports.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4 max-w-2xl">
              <div className="flex items-center gap-4">
                {church.logo_url ? (
                  <img
                    src={church.logo_url}
                    alt={church.name}
                    className="h-16 w-16 rounded-lg object-contain border border-slate-200 bg-white p-1"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
                    <Building2 className="h-7 w-7" />
                  </div>
                )}
                <div className="space-y-1 flex-1">
                  <Label htmlFor="logo">Church Logo (PNG, JPG, WebP)</Label>
                  <Input
                    id="logo"
                    name="logo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="text-xs"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="name">Church Name *</Label>
                  <Input
                    id="name"
                    name="name"
                    required
                    defaultValue={church.name}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="branch_name">Center / Branch Name</Label>
                  <Input
                    id="branch_name"
                    name="branch_name"
                    defaultValue={church.branch_name ?? ""}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="address">Church Address</Label>
                <Input
                  id="address"
                  name="address"
                  defaultValue={church.address ?? ""}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    name="phone"
                    defaultValue={church.phone ?? ""}
                    placeholder="+231 ..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email">Official Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    defaultValue={church.email ?? ""}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="website">Website</Label>
                  <Input
                    id="website"
                    name="website"
                    defaultValue={church.website ?? ""}
                    placeholder="https://..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="country">Country</Label>
                  <Input
                    id="country"
                    name="country"
                    defaultValue={church.country ?? "Liberia"}
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={savingProfile}
                className="bg-slate-900 text-white hover:bg-slate-800"
              >
                {savingProfile ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Save Church Profile
              </Button>
            </form>
          </CardContent>
        </Card>
      </TabsContent>

      {/* TAB 2: REPORTING & FINANCIAL SETTINGS */}
      <TabsContent value="reporting">
        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base">
              Reporting &amp; Financial Configuration
            </CardTitle>
            <CardDescription>
              Configure reference numbering, default PDF template, approver, and
              optional reference exchange rate.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveConfig} className="space-y-4 max-w-2xl">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="report_prefix">Report Reference Prefix</Label>
                  <Input
                    id="report_prefix"
                    required
                    value={reportPrefix}
                    onChange={(e) => setReportPrefix(e.target.value)}
                    placeholder="LFANM-WR"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="period_label">Reporting Period Label</Label>
                  <Input
                    id="period_label"
                    required
                    value={periodLabel}
                    onChange={(e) => setPeriodLabel(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Default PDF Report Template</Label>
                  <Select
                    value={defaultTemplate}
                    onValueChange={(val) => {
                      if (val === "original" || val === "modern") {
                        setDefaultTemplate(val);
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="original">
                        Original 3-Page Form
                      </SelectItem>
                      <SelectItem value="modern">Modern Professional</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Default Report Approver</Label>
                  <Select
                    value={defaultApproverId}
                    onValueChange={(val) => {
                      if (val) setDefaultApproverId(val);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Any Active Pastor" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Any Active Pastor</SelectItem>
                      {approvers.map((ap) => (
                        <SelectItem key={ap.id} value={ap.id}>
                          {ap.full_name} ({ap.role})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fx_rate">
                  Reference Exchange Rate (1 USD = ? LRD, Optional)
                </Label>
                <Input
                  id="fx_rate"
                  type="number"
                  step="0.01"
                  min="0"
                  value={exchangeRate}
                  onChange={(e) => setExchangeRate(e.target.value)}
                  placeholder="e.g., 195.00"
                />
                <p className="text-xs text-slate-500">
                  LRD and USD balances are always stored and reported
                  separately.
                </p>
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={requireSignatures}
                  onChange={(e) => setRequireSignatures(e.target.checked)}
                />
                Display signature blocks on generated PDF reports
              </label>

              <Button
                type="submit"
                disabled={savingConfig}
                className="bg-slate-900 text-white hover:bg-slate-800"
              >
                {savingConfig ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Save Configuration
              </Button>
            </form>
          </CardContent>
        </Card>
      </TabsContent>

      {/* TAB 3: ACCESS & ROLES SHORTCUT */}
      <TabsContent value="users">
        <Card className="border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-base">
              Three-Role Access Model
            </CardTitle>
            <CardDescription>
              Centralized security restricted to Administrator, Pastor, and
              Secretary accounts.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-600">
            <p>
              All church departments (Choir, Ushers, Sunday School, Youth,
              Women&apos;s, Men&apos;s, Evangelism, Prayer) operate as reporting
              and financial categories supervised by the three authorized roles.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/users"
                className={cn(
                  buttonVariants({ size: "sm" }),
                  "bg-slate-900 text-white hover:bg-slate-800"
                )}
              >
                <ShieldCheck className="mr-2 h-4 w-4" />
                Open Users &amp; Roles Management
              </Link>
              <Link
                href="/finance"
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" })
                )}
              >
                Manage Financial Categories
              </Link>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}