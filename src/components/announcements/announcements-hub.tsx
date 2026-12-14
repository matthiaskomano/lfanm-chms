"use client";

import { useState } from "react";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { toggleAnnouncementPublishAction } from "@/app/(dashboard)/announcements/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PRIORITY_STYLES, type AnnouncementItem } from "@/types/ministry";
import { AnnouncementFormDialog } from "./announcement-form-dialog";

export function AnnouncementsHub({
  announcements,
  canEdit,
}: {
  announcements: AnnouncementItem[];
  canEdit: boolean;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const visibleList = canEdit
    ? announcements
    : announcements.filter((a) => a.is_published);

  const handleTogglePublish = async (id: string, nextVal: boolean) => {
    setBusyId(id);
    const res = await toggleAnnouncementPublishAction(id, nextVal);
    setBusyId(null);
    if (res.error) toast.error(res.error);
    else toast.success(res.success);
  };

  return (
    <div className="space-y-4">
      {canEdit && (
        <div className="flex justify-end">
          <AnnouncementFormDialog mode="create" />
        </div>
      )}

      {visibleList.length === 0 ? (
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-8 text-center text-sm text-slate-500">
            No church announcements posted yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {visibleList.map((a) => {
            const pBadge = PRIORITY_STYLES[a.priority] ?? PRIORITY_STYLES.normal;
            return (
              <Card
                key={a.id}
                className={`border-slate-200 bg-white shadow-xs ${
                  !a.is_published ? "opacity-70" : ""
                }`}
              >
                <CardContent className="p-5 space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className={pBadge.className}>
                          {pBadge.label}
                        </Badge>
                        {!a.is_published && (
                          <Badge variant="secondary" className="text-[11px]">
                            Draft / Unpublished
                          </Badge>
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {a.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Posted by {a.author_name} ·{" "}
                        {format(parseISO(a.created_at), "MMM d, yyyy h:mm a")}
                      </p>
                    </div>

                    {canEdit && (
                      <div className="flex items-center gap-2">
                        <AnnouncementFormDialog mode="edit" announcement={a} />
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === a.id}
                          onClick={() =>
                            handleTogglePublish(a.id, !a.is_published)
                          }
                          className="h-8 text-xs"
                        >
                          {a.is_published ? (
                            <>
                              <EyeOff className="mr-1 h-3.5 w-3.5" />
                              Hide
                            </>
                          ) : (
                            <>
                              <Eye className="mr-1 h-3.5 w-3.5" />
                              Publish
                            </>
                          )}
                        </Button>
                      </div>
                    )}
                  </div>

                  <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {a.body}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}