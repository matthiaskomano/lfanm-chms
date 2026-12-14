"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import {
  Archive,
  Download,
  Eye,
  Printer,
  Search,
} from "lucide-react";
import { updateMemberStatusAction } from "@/app/(dashboard)/membership/actions";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  MEMBERSHIP_STATUS_STYLES,
  type MemberRecord,
} from "@/types/membership";
import { MemberFormDialog } from "./member-form-dialog";

interface MembersDirectoryProps {
  members: MemberRecord[];
  canEdit: boolean;
}

export function MembersDirectory({ members, canEdit }: MembersDirectoryProps) {
  const [search, setSearch] = useState("");
  const [genderFilter, setGenderFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (genderFilter !== "all" && m.gender !== genderFilter) return false;
      if (statusFilter !== "all" && m.status !== statusFilter) return false;
      if (!q) return true;

      const fullName = `${m.first_name} ${m.middle_name ?? ""} ${m.last_name}`.toLowerCase();
      return (
        fullName.includes(q) ||
        m.member_code.toLowerCase().includes(q) ||
        (m.phone ?? "").toLowerCase().includes(q) ||
        (m.email ?? "").toLowerCase().includes(q)
      );
    });
  }, [members, search, genderFilter, statusFilter]);

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      toast.error("No members match the current filters.");
      return;
    }

    const headers = [
      "Member ID",
      "First Name",
      "Middle Name",
      "Last Name",
      "Gender",
      "Date of Birth",
      "Phone",
      "Email",
      "Address",
      "Country",
      "Occupation",
      "Marital Status",
      "Emergency Contact",
      "Date Joined",
      "Status",
    ];

    const escapeCell = (val: string | null | undefined) =>
      `"${String(val ?? "").replace(/"/g, '""')}"`;

    const rows = filtered.map((m) =>
      [
        m.member_code,
        m.first_name,
        m.middle_name,
        m.last_name,
        m.gender,
        m.date_of_birth,
        m.phone,
        m.email,
        m.residential_address,
        m.country,
        m.occupation,
        m.marital_status,
        m.emergency_contact,
        m.date_joined,
        m.status,
      ]
        .map(escapeCell)
        .join(",")
    );

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `lfanm-members-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} member records.`);
  };

  const handleArchive = async (memberId: string) => {
    setBusyId(memberId);
    const res = await updateMemberStatusAction(memberId, "archived");
    setBusyId(null);
    if (res.error) toast.error(res.error);
    else toast.success(res.success);
  };

  return (
    <div className="space-y-4">
      {/* Search, Filters & Actions Bar */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search name, ID, phone, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select
            value={genderFilter}
            onValueChange={(val) => {
              if (val) setGenderFilter(val);
            }}
          >
            <SelectTrigger className="w-full sm:w-36">
              <SelectValue placeholder="Gender" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Genders</SelectItem>
              <SelectItem value="Male">Male</SelectItem>
              <SelectItem value="Female">Female</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={(val) => {
              if (val) setStatusFilter(val);
            }}
          >
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
              <SelectItem value="transferred">Transferred</SelectItem>
              <SelectItem value="deceased">Deceased</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
          >
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
          >
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
          {canEdit && <MemberFormDialog mode="create" />}
        </div>
      </div>

      {/* Results Count */}
      <p className="text-xs text-slate-500">
        Showing {filtered.length} of {members.length} registered members
      </p>

      {/* Mobile Cards (< md) */}
      <div className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <Card className="border-slate-200 bg-white">
            <CardContent className="p-6 text-center text-sm text-slate-500">
              No church members found.
            </CardContent>
          </Card>
        ) : (
          filtered.map((m) => {
            const badge = MEMBERSHIP_STATUS_STYLES[m.status];
            return (
              <Card key={m.id} className="border-slate-200 bg-white">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {m.first_name} {m.middle_name ? `${m.middle_name} ` : ""}
                        {m.last_name}
                      </p>
                      <p className="text-xs font-mono text-slate-500">
                        {m.member_code} · {m.gender ?? "—"}
                      </p>
                    </div>
                    <Badge variant="outline" className={badge.className}>
                      {badge.label}
                    </Badge>
                  </div>

                  <div className="text-xs text-slate-600 space-y-0.5">
                    <p>Phone: {m.phone || "—"}</p>
                    <p>
                      Joined:{" "}
                      {m.date_joined
                        ? format(parseISO(m.date_joined), "MMM d, yyyy")
                        : "—"}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Link
                      href={`/membership/${m.id}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "flex-1"
                      )}
                    >
                      <Eye className="mr-1.5 h-3.5 w-3.5" />
                      View Profile
                    </Link>
                    {canEdit && m.status !== "archived" && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === m.id}
                        onClick={() => handleArchive(m.id)}
                        className="text-slate-600"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Desktop Table (>= md) */}
      <div className="hidden md:block rounded-lg border border-slate-200 bg-white overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>Member ID</TableHead>
              <TableHead>Full Name</TableHead>
              <TableHead>Gender</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Date Joined</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-10 text-center text-sm text-slate-500"
                >
                  No church members found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((m) => {
                const badge = MEMBERSHIP_STATUS_STYLES[m.status];
                return (
                  <TableRow key={m.id}>
                    <TableCell className="font-mono text-xs text-slate-600">
                      {m.member_code}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/membership/${m.id}`}
                        className="font-medium text-slate-900 hover:text-emerald-700 hover:underline"
                      >
                        {m.first_name} {m.middle_name ? `${m.middle_name} ` : ""}
                        {m.last_name}
                      </Link>
                      {m.email && (
                        <p className="text-xs text-slate-500">{m.email}</p>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {m.gender ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {m.phone || "—"}
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {m.date_joined
                        ? format(parseISO(m.date_joined), "MMM d, yyyy")
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={badge.className}>
                        {badge.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Link
                        href={`/membership/${m.id}`}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "h-8 text-xs"
                        )}
                      >
                        <Eye className="mr-1 h-3.5 w-3.5" />
                        Profile
                      </Link>
                      {canEdit && m.status !== "archived" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === m.id}
                          onClick={() => handleArchive(m.id)}
                          className="h-8 text-xs text-slate-600"
                        >
                          <Archive className="mr-1 h-3.5 w-3.5" />
                          Archive
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}