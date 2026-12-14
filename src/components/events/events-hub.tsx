"use client";

import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { CalendarDays, MapPin, Search, Users } from "lucide-react";
import { updateEventAttendanceAction } from "@/app/(dashboard)/events/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ChurchEventItem } from "@/types/ministry";
import { EventFormDialog } from "./event-form-dialog";

export function EventsHub({
  events,
  canEdit,
}: {
  events: ChurchEventItem[];
  canEdit: boolean;
}) {
  const [search, setSearch] = useState("");
  const [attendanceDrafts, setAttendanceDrafts] = useState<
    Record<string, number>
  >({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const nowMs = Date.now();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (ev) =>
        ev.title.toLowerCase().includes(q) ||
        ev.event_type.toLowerCase().includes(q) ||
        ev.department_tag.toLowerCase().includes(q) ||
        (ev.location ?? "").toLowerCase().includes(q)
    );
  }, [events, search]);

  const upcoming = useMemo(
    () =>
      filtered
        .filter((ev) => new Date(ev.event_date).getTime() >= nowMs)
        .sort((a, b) => a.event_date.localeCompare(b.event_date)),
    [filtered, nowMs]
  );

  const past = useMemo(
    () =>
      filtered
        .filter((ev) => new Date(ev.event_date).getTime() < nowMs)
        .sort((a, b) => b.event_date.localeCompare(a.event_date)),
    [filtered, nowMs]
  );

  const handleQuickAttendanceSave = async (eventId: string) => {
    const count = attendanceDrafts[eventId];
    if (count === undefined) return;
    setSavingId(eventId);
    const res = await updateEventAttendanceAction(eventId, count);
    setSavingId(null);
    if (res.error) toast.error(res.error);
    else toast.success(res.success);
  };

  const renderEventCards = (list: ChurchEventItem[], emptyText: string) => {
    if (list.length === 0) {
      return (
        <Card className="border-slate-200 bg-white">
          <CardContent className="p-8 text-center text-sm text-slate-500">
            {emptyText}
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((ev) => {
          const draftVal = attendanceDrafts[ev.id] ?? ev.attendance_count;
          return (
            <Card key={ev.id} className="border-slate-200 bg-white shadow-xs">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant="outline"
                        className="bg-emerald-50 text-emerald-800 border-emerald-200 text-[11px]"
                      >
                        {ev.event_type}
                      </Badge>
                      <Badge variant="secondary" className="text-[11px]">
                        {ev.department_tag}
                      </Badge>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {ev.title}
                    </h3>
                  </div>
                  {canEdit && <EventFormDialog mode="edit" event={ev} />}
                </div>

                <div className="space-y-1 text-xs text-slate-600">
                  <p className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                    {format(
                      parseISO(ev.event_date),
                      "EEEE, MMM d, yyyy · h:mm a"
                    )}
                  </p>
                  {ev.location && (
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span>{ev.location}</span>
                    </p>
                  )}
                </div>

                {ev.description && (
                  <p className="text-sm text-slate-600 whitespace-pre-wrap">
                    {ev.description}
                  </p>
                )}

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-600">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    <span>Attendance:</span>
                    {!canEdit && (
                      <strong className="text-slate-900">
                        {ev.attendance_count}
                      </strong>
                    )}
                  </div>

                  {canEdit && (
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={0}
                        value={draftVal}
                        onChange={(e) =>
                          setAttendanceDrafts((prev) => ({
                            ...prev,
                            [ev.id]: Number(e.target.value),
                          }))
                        }
                        className="h-8 w-20 text-xs"
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={
                          savingId === ev.id || draftVal === ev.attendance_count
                        }
                        onClick={() => handleQuickAttendanceSave(ev.id)}
                        className="h-8 text-xs"
                      >
                        Save
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search events, categories, location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        {canEdit && <EventFormDialog mode="create" />}
      </div>

      <Tabs defaultValue="upcoming" className="space-y-4">
        <TabsList className="bg-white border border-slate-200">
          <TabsTrigger value="upcoming">
            Upcoming Events ({upcoming.length})
          </TabsTrigger>
          <TabsTrigger value="past">
            Previous Events ({past.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming">
          {renderEventCards(upcoming, "No upcoming events scheduled.")}
        </TabsContent>
        <TabsContent value="past">
          {renderEventCards(past, "No previous events recorded.")}
        </TabsContent>
      </Tabs>
    </div>
  );
}