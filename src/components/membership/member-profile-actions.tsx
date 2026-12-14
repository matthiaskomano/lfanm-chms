"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Archive, RotateCcw } from "lucide-react";
import { updateMemberStatusAction } from "@/app/(dashboard)/membership/actions";
import { Button } from "@/components/ui/button";
import type { MemberRecord } from "@/types/membership";
import { MemberFormDialog } from "./member-form-dialog";
import { RecordMilestoneDialog } from "./record-milestone-dialog";

export function MemberProfileActions({ member }: { member: MemberRecord }) {
  const [busy, setBusy] = useState(false);
  const fullName = `${member.first_name} ${member.last_name}`;

  const handleToggleArchive = async () => {
    setBusy(true);
    const nextStatus = member.status === "archived" ? "active" : "archived";
    const res = await updateMemberStatusAction(member.id, nextStatus);
    setBusy(false);
    if (res.error) toast.error(res.error);
    else toast.success(res.success);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <MemberFormDialog mode="edit" member={member} />
      <RecordMilestoneDialog memberId={member.id} memberName={fullName} />
      <Button
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={handleToggleArchive}
        className={
          member.status === "archived"
            ? "text-emerald-700 border-emerald-200"
            : "text-red-600 border-red-200"
        }
      >
        {member.status === "archived" ? (
          <>
            <RotateCcw className="mr-2 h-4 w-4" />
            Restore Member
          </>
        ) : (
          <>
            <Archive className="mr-2 h-4 w-4" />
            Archive
          </>
        )}
      </Button>
    </div>
  );
}