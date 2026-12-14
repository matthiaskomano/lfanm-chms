"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, Loader2, Save, Search } from "lucide-react";
import { saveMemberCheckInsAction } from "@/app/(dashboard)/attendance/actions";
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
import { cn } from "@/lib/utils";
import type { CheckInMemberItem } from "@/types/attendance";

interface MemberCheckInPanelProps {
  attendanceRecordId: string;
  members: CheckInMemberItem[];
  initialPresentIds: string[];
  canEdit: boolean;
}

export function MemberCheckInPanel({
  attendanceRecordId,
  members,
  initialPresentIds,
  canEdit,
}: MemberCheckInPanelProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(initialPresentIds)
  );
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) =>
      `${m.first_name} ${m.last_name} ${m.member_code}`
        .toLowerCase()
        .includes(q)
    );
  }, [members, search]);

  const toggleMember = (id: string) => {
    if (!canEdit) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    const res = await saveMemberCheckInsAction(
      attendanceRecordId,
      Array.from(selectedIds)
    );
    setSaving(false);

    if (res.error) toast.error(res.error);
    else toast.success(res.success);
  };

  return (
    <Card className="border-slate-200 bg-white">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base text-slate-900">
            Individual Member Attendance Check-In
          </CardTitle>
          <CardDescription>
            {selectedIds.size} of {members.length} active member(s) marked
            present
          </CardDescription>
        </div>

        {canEdit && (
          <Button
            size="sm"
            disabled={saving}
            onClick={handleSave}
            className="bg-slate-900 text-white hover:bg-slate-800"
          >
            {saving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Save Check-In ({selectedIds.size})
          </Button>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search active members..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {filtered.length === 0 ? (
          <p className="text-sm text-slate-500">
            No active members match your search.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((m) => {
              const isPresent = selectedIds.has(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => toggleMember(m.id)}
                  className={cn(
                    "flex items-center justify-between rounded-lg border p-3 text-left transition-colors",
                    isPresent
                      ? "border-emerald-300 bg-emerald-50/70"
                      : "border-slate-200 bg-white hover:bg-slate-50",
                    !canEdit && "cursor-default"
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {m.first_name} {m.last_name}
                    </p>
                    <p className="text-xs font-mono text-slate-500">
                      {m.member_code} · {m.gender ?? "—"}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      isPresent
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-white text-slate-400 border-slate-200"
                    }
                  >
                    {isPresent ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      "Absent"
                    )}
                  </Badge>
                </button>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}