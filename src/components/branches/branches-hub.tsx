"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Building2,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FileText,
  Loader2,
  MapPin,
  Phone,
  Plus,
  Power,
  Search,
  Shield,
  Upload,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  assignStaffToBranchAction,
  createBranchAction,
  toggleBranchStatusAction,
  updateBranchAction,
} from "@/app/(dashboard)/branches/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { BranchStaffProfile, BranchWithStats } from "@/types/branch";

interface BranchesHubProps {
  branches: BranchWithStats[];
  allStaff: BranchStaffProfile[];
}

const MAX_LOGO_BYTES = 5 * 1024 * 1024; // 5 MB

export function BranchesHub({ branches, allStaff }: BranchesHubProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">(
    "all"
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<BranchWithStats | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);

  // Logo Upload State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoFileName, setLogoFileName] = useState<string | null>(null);

  // Assign Staff Modal
  const [assignBranch, setAssignBranch] = useState<BranchWithStats | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState("");

  const activeCount = branches.filter((b) => b.status === "active").length;
  const totalMembers = branches.reduce((sum, b) => sum + b.member_count, 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return branches.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        (b.branch_name ?? "").toLowerCase().includes(q) ||
        b.branch_code.toLowerCase().includes(q) ||
        (b.location ?? "").toLowerCase().includes(q)
      );
    });
  }, [branches, search, statusFilter]);

  const openCreate = () => {
    setEditingBranch(null);
    setLogoPreview(null);
    setLogoFileName(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setFormOpen(true);
  };

  const openEdit = (branch: BranchWithStats) => {
    setEditingBranch(branch);
    setLogoPreview(branch.logo_url ?? null);
    setLogoFileName(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setFormOpen(true);
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_LOGO_BYTES) {
      toast.error("Logo image must be smaller than 5 MB.");
      e.target.value = "";
      return;
    }

    setLogoFileName(file.name);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleClearSelectedLogo = () => {
    if (fileInputRef.current) fileInputRef.current.value = "";
    setLogoFileName(null);
    setLogoPreview(editingBranch?.logo_url ?? null);
  };

  const handleSubmitBranch = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    const formData = new FormData(e.currentTarget);

    const res = editingBranch
      ? await updateBranchAction(editingBranch.id, formData)
      : await createBranchAction(formData);

    setSubmitting(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(res.success);
    setFormOpen(false);
    setEditingBranch(null);
    setLogoPreview(null);
    setLogoFileName(null);
  };

  const handleToggleStatus = async (branch: BranchWithStats) => {
    const nextStatus = branch.status === "active" ? "inactive" : "active";
    setBusyId(branch.id);
    const res = await toggleBranchStatusAction(branch.id, nextStatus);
    setBusyId(null);
    if (res.error) toast.error(res.error);
    else toast.success(res.success);
  };

  const handleAssignStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignBranch || !selectedStaffId) return;
    setSubmitting(true);
    const res = await assignStaffToBranchAction(selectedStaffId, assignBranch.id);
    setSubmitting(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(res.success);
    setAssignBranch(null);
    setSelectedStaffId("");
  };

  const selectedStaff = allStaff.find((s) => s.id === selectedStaffId);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-5 py-6 text-white shadow-md sm:px-7">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#2E8B57]/25 blur-3xl" />
        <div className="relative z-10 flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-[#2E8B57]/25 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
              Central Administration · Multi-Branch Network
            </div>
            <h1 className="mt-1.5 text-xl font-bold tracking-tight text-white sm:text-2xl">
              Church Branch Management
            </h1>
            <p className="mt-0.5 text-xs text-sky-100/90 sm:text-sm">
              Register church branches, assign Pastors &amp; Secretaries, and
              monitor ministry-wide operations.
            </p>
          </div>

          <Button
            type="button"
            onClick={openCreate}
            className="h-10 rounded-xl bg-[#2E8B57] px-4 text-xs font-semibold text-white shadow-md hover:bg-[#247246]"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Register New Branch
          </Button>
        </div>
      </section>

      {/* Summary KPI Row */}
      <section className="grid gap-4 sm:grid-cols-3">
        <Card className="rounded-2xl border-slate-200/80 py-0">
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Registered Branches
              </p>
              <p className="mt-1 text-2xl font-bold text-[#0D2B4E]">
                {branches.length}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-[#123B6D]">
              <Building2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200/80 py-0">
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Active Branches
              </p>
              <p className="mt-1 text-2xl font-bold text-[#186043]">
                {activeCount}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-[#2E8B57]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200/80 py-0">
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Total Members (All Branches)
              </p>
              <p className="mt-1 text-2xl font-bold text-[#0D2B4E]">
                {totalMembers.toLocaleString()}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Search & Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_rgba(13,43,78,0.04)] sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search branch name, code, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 rounded-xl border-slate-200 bg-slate-50/60 pl-10 text-sm"
          />
        </div>

        <Select
          value={statusFilter}
          onValueChange={(v) => {
            if (v === "all" || v === "active" || v === "inactive") {
              setStatusFilter(v);
            }
          }}
        >
          <SelectTrigger className="h-10 w-full rounded-xl border-slate-200 bg-slate-50/60 text-xs font-semibold text-[#0D2B4E] sm:w-40">
            <SelectValue>
              {statusFilter === "all"
                ? "All Statuses"
                : statusFilter === "active"
                  ? "Active Only"
                  : "Inactive Only"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="active">Active Only</SelectItem>
            <SelectItem value="inactive">Inactive Only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Branches Grid */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((branch) => {
          const isActive = branch.status === "active";
          return (
            <Card
              key={branch.id}
              className="flex flex-col justify-between rounded-2xl border-slate-200/80 bg-white py-0 shadow-[0_2px_10px_rgba(13,43,78,0.04)] transition-all hover:shadow-md"
            >
              <CardHeader className="border-b border-slate-100 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                      {branch.logo_url ? (
                        <img
                          src={branch.logo_url}
                          alt={branch.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Shield className="h-6 w-6 text-[#0D2B4E]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base font-bold text-[#0D2B4E]">
                        {branch.name}
                      </CardTitle>
                      <CardDescription className="mt-0.5 flex items-center gap-1.5 text-xs">
                        <span className="font-mono font-semibold text-[#123B6D]">
                          {branch.branch_code}
                        </span>
                        {branch.is_headquarters && (
                          <Badge className="bg-[#0D2B4E] px-1.5 py-0 text-[10px] text-white">
                            HQ
                          </Badge>
                        )}
                      </CardDescription>
                    </div>
                  </div>

                  <Badge
                    variant="outline"
                    className={
                      isActive
                        ? "shrink-0 border-emerald-200 bg-emerald-50 text-[#186043]"
                        : "shrink-0 border-slate-200 bg-slate-100 text-slate-600"
                    }
                  >
                    {isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="flex flex-1 flex-col justify-between gap-4 p-5">
                <div className="space-y-2 text-xs text-slate-600">
                  {branch.location && (
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#2E8B57]" />
                      <span className="truncate">
                        {branch.location}
                        {branch.country ? `, ${branch.country}` : ""}
                      </span>
                    </p>
                  )}
                  {branch.phone && (
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-[#123B6D]" />
                      <span>{branch.phone}</span>
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <p className="text-[10px] font-semibold uppercase text-slate-400">
                        Members
                      </p>
                      <p className="mt-0.5 text-base font-bold text-[#0D2B4E]">
                        {branch.member_count.toLocaleString()}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <p className="text-[10px] font-semibold uppercase text-slate-400">
                        Assigned Staff
                      </p>
                      <p className="mt-0.5 text-base font-bold text-[#0D2B4E]">
                        {branch.staff.length}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-2.5 text-[11px]">
                    <p>
                      <span className="font-semibold text-[#0D2B4E]">
                        Pastor:
                      </span>{" "}
                      {branch.pastor_name ||
                        branch.staff.find((s) => s.role === "pastor")
                          ?.full_name ||
                        "Unassigned"}
                    </p>
                    <p className="mt-0.5">
                      <span className="font-semibold text-[#0D2B4E]">
                        Secretary:
                      </span>{" "}
                      {branch.secretary_name ||
                        branch.staff.find((s) => s.role === "secretary")
                          ?.full_name ||
                        "Unassigned"}
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
                  <Link
                    href={`/dashboard?branch=${branch.id}`}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#0D2B4E] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#123B6D]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Dashboard
                  </Link>
                  <Link
                    href={`/weekly-reports?branch=${branch.id}`}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-[#0D2B4E] hover:bg-slate-50"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Reports
                  </Link>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => openEdit(branch)}
                    className="h-8 rounded-lg px-2.5 text-xs"
                  >
                    <Edit3 className="mr-1 h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setAssignBranch(branch);
                      setSelectedStaffId("");
                    }}
                    className="h-8 rounded-lg border-emerald-200 bg-emerald-50/70 px-2.5 text-xs text-[#186043] hover:bg-emerald-100"
                  >
                    <UserCheck className="mr-1 h-3.5 w-3.5" />
                    Assign
                  </Button>
                  {!branch.is_headquarters && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyId === branch.id}
                      onClick={() => handleToggleStatus(branch)}
                      className="h-8 rounded-lg px-2.5 text-xs text-slate-600"
                    >
                      {busyId === branch.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Power className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Create / Edit Branch Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl p-0 sm:max-w-xl">
          <div className="bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-6 py-5 text-white">
            <DialogHeader className="text-left">
              <DialogTitle className="text-lg font-bold text-white">
                {editingBranch
                  ? `Edit ${editingBranch.name}`
                  : "Register New Church Branch"}
              </DialogTitle>
              <DialogDescription className="text-xs text-sky-100/85">
                Configure branch identity, location, logo, and leadership
                contacts.
              </DialogDescription>
            </DialogHeader>
          </div>

          <form onSubmit={handleSubmitBranch} className="space-y-4 p-6">
            {/* Preserve existing logo URL if no new file is uploaded */}
            <input
              type="hidden"
              name="existing_logo_url"
              value={editingBranch?.logo_url ?? ""}
            />

            {/* Branch Logo Upload */}
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="Branch logo preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Shield className="h-6 w-6 text-[#0D2B4E]" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0D2B4E]">
                    Branch Logo (Optional)
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    {logoFileName
                      ? logoFileName
                      : "PNG, JPG, WebP, or SVG · Max 5 MB"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  id="logo"
                  name="logo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml"
                  onChange={handleLogoChange}
                  className="hidden"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-9 rounded-lg border-slate-300 bg-white px-3 text-xs font-semibold text-[#0D2B4E] hover:bg-slate-100"
                >
                  <Upload className="mr-1.5 h-3.5 w-3.5 text-[#2E8B57]" />
                  {logoPreview ? "Change Logo" : "Upload Logo"}
                </Button>
                {logoFileName && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={handleClearSelectedLogo}
                    className="h-9 w-9 rounded-lg p-0 text-slate-500 hover:text-rose-600"
                    title="Clear selected file"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="name">Church / Branch Name *</Label>
                <Input
                  id="name"
                  name="name"
                  required
                  defaultValue={editingBranch?.name ?? ""}
                  placeholder="e.g., LFANM Paynesville Branch"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="branch_code">Branch Code *</Label>
                <Input
                  id="branch_code"
                  name="branch_code"
                  required
                  defaultValue={editingBranch?.branch_code ?? ""}
                  placeholder="e.g., LFANM-PYN"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="branch_name">Short Label</Label>
                <Input
                  id="branch_name"
                  name="branch_name"
                  defaultValue={editingBranch?.branch_name ?? ""}
                  placeholder="e.g., Paynesville Assembly"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="location">City / Location</Label>
                <Input
                  id="location"
                  name="location"
                  defaultValue={editingBranch?.location ?? ""}
                  placeholder="e.g., Paynesville, Montserrado"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="country">Country</Label>
                <Input
                  id="country"
                  name="country"
                  defaultValue={editingBranch?.country ?? "Liberia"}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  name="phone"
                  defaultValue={editingBranch?.phone ?? ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pastor_name">Branch Pastor Name</Label>
                <Input
                  id="pastor_name"
                  name="pastor_name"
                  defaultValue={editingBranch?.pastor_name ?? ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="secretary_name">Branch Secretary Name</Label>
                <Input
                  id="secretary_name"
                  name="secretary_name"
                  defaultValue={editingBranch?.secretary_name ?? ""}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="address">Street Address</Label>
              <Input
                id="address"
                name="address"
                defaultValue={editingBranch?.address ?? ""}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-[#2E8B57] text-white hover:bg-[#247246]"
              >
                {submitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {editingBranch ? "Save Changes" : "Register Branch"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Pastor / Secretary Dialog */}
      <Dialog
        open={Boolean(assignBranch)}
        onOpenChange={(open) => {
          if (!open) setAssignBranch(null);
        }}
      >
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[#0D2B4E]">
              Assign Staff to {assignBranch?.name}
            </DialogTitle>
            <DialogDescription>
              Select an existing Pastor or Secretary account to lock to this
              branch.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAssignStaff} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label>Pastor or Secretary Account</Label>
              <Select
                value={selectedStaffId}
                onValueChange={(v) => {
                  if (v) setSelectedStaffId(v);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a staff member">
                    {selectedStaff
                      ? `${selectedStaff.full_name ?? selectedStaff.email} (${selectedStaff.role})`
                      : "Choose a staff member"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {allStaff.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.full_name ?? s.email} — {s.role}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAssignBranch(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting || !selectedStaffId}
                className="bg-[#2E8B57] text-white hover:bg-[#247246]"
              >
                {submitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Assign to Branch
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}