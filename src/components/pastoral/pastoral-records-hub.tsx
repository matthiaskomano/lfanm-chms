"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { Download, Lock, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import type { SimpleMemberOption } from "@/types/finance";
import {
  PASTORAL_TYPE_META,
  type PastoralRecordItem,
} from "@/types/ministry";
import { PastoralRecordDialog } from "./pastoral-record-dialog";

interface PastoralRecordsHubProps {
  records: PastoralRecordItem[];
  members: SimpleMemberOption[];
  canEdit: boolean;
}

export function PastoralRecordsHub({
  records,
  members,
  canEdit,
}: PastoralRecordsHubProps) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (typeFilter !== "all" && r.record_type !== typeFilter) return false;
      if (!q) return true;
      return (
        r.person_name.toLowerCase().includes(q) ||
        (r.minister_responsible ?? "").toLowerCase().includes(q) ||
        (r.description ?? "").toLowerCase().includes(q) ||
        (r.notes ?? "").toLowerCase().includes(q)
      );
    });
  }, [records, search, typeFilter]);

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      toast.error("No pastoral records to export.");
      return;
    }
    const headers = [
      "Date",
      "Type",
      "Person Name",
      "Minister Responsible",
      "Description",
      "Follow-Up Status",
      "Notes",
    ];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = filtered.map((r) =>
      [
        r.record_date,
        PASTORAL_TYPE_META[r.record_type].label,
        r.person_name,
        r.minister_responsible ?? "",
        r.description ?? "",
        r.followup_status ?? "",
        r.notes ?? "",
      ]
        .map(esc)
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lfanm-pastoral-records-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} pastoral records.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-900">
        <Lock className="h-3.5 w-3.5 shrink-0" />
        Confidential Pastoral Care Records — restricted to Administrator,
        Pastor, and Secretary accounts.
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search person, minister, description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select
            value={typeFilter}
            onValueChange={(val) => {
              if (val) setTypeFilter(val);
            }}
          >
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="All Record Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Record Types</SelectItem>
              <SelectItem value="baptism">Baptisms</SelectItem>
              <SelectItem value="dedication">Child Dedications</SelectItem>
              <SelectItem value="salvation">Salvation Decisions</SelectItem>
              <SelectItem value="rededication">Rededications</SelectItem>
              <SelectItem value="new_convert">New Converts</SelectItem>
              <SelectItem value="followup">Pastoral Follow-Ups</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="mr-1.5 h-4 w-4" />
            Export CSV
          </Button>
          {canEdit && (
            <PastoralRecordDialog mode="create" members={members} />
          )}
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <Card className="border-slate-200 bg-white">
            <CardContent className="p-6 text-center text-sm text-slate-500">
              No pastoral records found.
            </CardContent>
          </Card>
        ) : (
          filtered.map((r) => {
            const meta = PASTORAL_TYPE_META[r.record_type];
            return (
              <Card key={r.id} className="border-slate-200 bg-white">
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {r.person_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {format(parseISO(r.record_date), "MMM d, yyyy")} ·{" "}
                        {r.minister_responsible || "Minister not listed"}
                      </p>
                    </div>
                    <Badge variant="outline" className={meta.className}>
                      {meta.label}
                    </Badge>
                  </div>
                  {r.description && (
                    <p className="text-xs text-slate-700">{r.description}</p>
                  )}
                  {r.notes && (
                    <p className="text-xs text-slate-500">{r.notes}</p>
                  )}
                  {canEdit && (
                    <div className="pt-1">
                      <PastoralRecordDialog
                        mode="edit"
                        members={members}
                        record={r}
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block rounded-lg border border-slate-200 bg-white overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>Date</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Person</TableHead>
              <TableHead>Minister</TableHead>
              <TableHead>Description &amp; Notes</TableHead>
              {canEdit && <TableHead className="text-right">Action</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={canEdit ? 6 : 5}
                  className="py-10 text-center text-sm text-slate-500"
                >
                  No pastoral records found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((r) => {
                const meta = PASTORAL_TYPE_META[r.record_type];
                return (
                  <TableRow key={r.id}>
                    <TableCell className="text-sm text-slate-600 whitespace-nowrap">
                      {format(parseISO(r.record_date), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={meta.className}>
                        {meta.label}
                      </Badge>
                      {r.record_type === "followup" && r.followup_status && (
                        <p className="mt-1 text-[11px] capitalize text-slate-500">
                          Status: {r.followup_status.replace("_", " ")}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      {r.member_id ? (
                        <Link
                          href={`/membership/${r.member_id}`}
                          className="font-medium text-slate-900 hover:text-emerald-700 hover:underline"
                        >
                          {r.person_name}
                        </Link>
                      ) : (
                        <span className="font-medium text-slate-900">
                          {r.person_name}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      {r.minister_responsible || "—"}
                    </TableCell>
                    <TableCell className="max-w-md">
                      <p className="text-sm text-slate-800">
                        {r.description || "—"}
                      </p>
                      {r.notes && (
                        <p className="text-xs text-slate-500 line-clamp-2">
                          {r.notes}
                        </p>
                      )}
                    </TableCell>
                    {canEdit && (
                      <TableCell className="text-right">
                        <PastoralRecordDialog
                          mode="edit"
                          members={members}
                          record={r}
                        />
                      </TableCell>
                    )}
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