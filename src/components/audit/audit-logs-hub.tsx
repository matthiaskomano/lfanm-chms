"use client";

import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { Download, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

export interface AuditLogRow {
  id: string;
  action: string;
  record_type: string;
  record_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
  user_name: string;
  user_role: string;
}

export function AuditLogsHub({ logs }: { logs: AuditLogRow[] }) {
  const [search, setSearch] = useState("");
  const [recordFilter, setRecordFilter] = useState("all");

  const recordTypes = useMemo(() => {
    const s = new Set<string>();
    for (const l of logs) s.add(l.record_type);
    return Array.from(s).sort();
  }, [logs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (recordFilter !== "all" && l.record_type !== recordFilter)
        return false;
      if (!q) return true;
      return (
        l.action.toLowerCase().includes(q) ||
        l.user_name.toLowerCase().includes(q) ||
        l.record_type.toLowerCase().includes(q) ||
        JSON.stringify(l.details ?? {})
          .toLowerCase()
          .includes(q)
      );
    });
  }, [logs, search, recordFilter]);

  const handleExportCsv = () => {
    const headers = ["Timestamp", "User", "Role", "Action", "Record Type", "Details"];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = filtered.map((l) =>
      [
        l.created_at,
        l.user_name,
        l.user_role,
        l.action,
        l.record_type,
        JSON.stringify(l.details ?? {}),
      ]
        .map(esc)
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lfanm-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} audit entries.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search user, action, or details..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select
            value={recordFilter}
            onValueChange={(val) => {
              if (val) setRecordFilter(val);
            }}
          >
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="All Record Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Record Types</SelectItem>
              {recordTypes.map((rt) => (
                <SelectItem key={rt} value={rt}>
                  {rt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button variant="outline" size="sm" onClick={handleExportCsv}>
          <Download className="mr-1.5 h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>Date &amp; Time</TableHead>
              <TableHead>User</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Module</TableHead>
              <TableHead>Change Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-10 text-center text-sm text-slate-500"
                >
                  No audit log entries found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                    {format(parseISO(l.created_at), "MMM d, yyyy h:mm a")}
                  </TableCell>
                  <TableCell>
                    <p className="text-sm font-medium text-slate-900">
                      {l.user_name}
                    </p>
                    <p className="text-[11px] capitalize text-slate-500">
                      {l.user_role}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className="font-mono text-[11px] bg-slate-50"
                    >
                      {l.action}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs font-mono text-slate-600">
                    {l.record_type}
                  </TableCell>
                  <TableCell className="max-w-md text-xs text-slate-600 font-mono truncate">
                    {l.details ? JSON.stringify(l.details) : "—"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}