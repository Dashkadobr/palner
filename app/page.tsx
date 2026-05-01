"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { addDays, formatISODate, formatMonthYear, getISOWeek, getWeekDays } from "@/lib/dates";
import { AccessGate, useAccessCode } from "@/components/AccessGate";
import { CalendarSheet } from "@/components/CalendarSheet";
import { PlannerShell } from "@/components/PlannerShell";
import { TopBar } from "@/components/TopBar";
import { DayCard, type SaveStatus } from "@/components/DayCard";
import type { IsoDate, NoteRecord, NotesByDate } from "@/types/planner";

function PlannerWeek() {
  const accessCode = useAccessCode();

  const [selectedWeekDate, setSelectedWeekDate] = useState<Date>(() => new Date());
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [notesByDate, setNotesByDate] = useState<Partial<NotesByDate>>({});
  const [saveStatusByDate, setSaveStatusByDate] = useState<
    Partial<Record<IsoDate, SaveStatus>>
  >({});
  const noteDates = useMemo(() => {
    const set = new Set<string>();
    for (const [k, v] of Object.entries(notesByDate)) {
      if ((v ?? "").trim()) set.add(k);
    }
    return set;
  }, [notesByDate]);

  const weekDays = useMemo(() => getWeekDays(selectedWeekDate), [selectedWeekDate]);
  const isoWeek = useMemo(() => getISOWeek(selectedWeekDate), [selectedWeekDate]);
  const monthYear = useMemo(() => formatMonthYear(selectedWeekDate), [selectedWeekDate]);
  const todayIso = useMemo(() => formatISODate(new Date()), []);
  const weekStartIso = useMemo(() => formatISODate(weekDays[0]) as IsoDate, [weekDays]);
  const weekEndIso = useMemo(() => formatISODate(weekDays[6]) as IsoDate, [weekDays]);

  const saveTimersRef = useRef<Partial<Record<IsoDate, ReturnType<typeof setTimeout>>>>({});
  const saveSeqRef = useRef<Partial<Record<IsoDate, number>>>({});
  const loadAbortRef = useRef<AbortController | null>(null);
  const dirtyRef = useRef<Partial<Record<IsoDate, boolean>>>({});

  useEffect(() => {
    const controller = new AbortController();
    loadAbortRef.current?.abort();
    loadAbortRef.current = controller;

    (async () => {
      try {
        const res = await fetch(`/api/notes?start=${weekStartIso}&end=${weekEndIso}`, {
          signal: controller.signal,
          headers: { "x-access-code": accessCode },
        });
        if (!res.ok) return;

        const json = (await res.json()) as { notes?: NoteRecord[] };
        const notes = Array.isArray(json.notes) ? json.notes : [];

        setNotesByDate((prev) => {
          const next = { ...prev };
          for (const n of notes) {
            const iso = n.date as IsoDate;
            if (dirtyRef.current[iso]) continue;
            next[iso] = n.content ?? "";
          }
          return next;
        });
      } catch {
        // ignore load errors for MVP
      }
    })();

    return () => controller.abort();
  }, [accessCode, weekStartIso, weekEndIso]);

  const scheduleSave = useCallback(
    (iso: IsoDate, content: string) => {
      dirtyRef.current[iso] = true;

      const existing = saveTimersRef.current[iso];
      if (existing) clearTimeout(existing);

      const nextSeq = (saveSeqRef.current[iso] ?? 0) + 1;
      saveSeqRef.current[iso] = nextSeq;

      setSaveStatusByDate((prev) => ({
        ...prev,
        [iso]: "saving",
      }));

      saveTimersRef.current[iso] = setTimeout(async () => {
        try {
          const res = await fetch("/api/notes", {
            method: "POST",
            headers: {
              "content-type": "application/json",
              "x-access-code": accessCode,
            },
            body: JSON.stringify({ date: iso, content }),
          });
          if (!res.ok) {
            let details: unknown = null;
            try {
              details = await res.json();
            } catch {
              // ignore
            }
            console.error("Save failed", { iso, status: res.status, details });
            throw new Error("Save failed");
          }

          if (saveSeqRef.current[iso] !== nextSeq) return;

          dirtyRef.current[iso] = false;
          setSaveStatusByDate((prev) => ({
            ...prev,
            [iso]: "saved",
          }));

          setTimeout(() => {
            if (dirtyRef.current[iso]) return;
            setSaveStatusByDate((prev) => ({
              ...prev,
              [iso]: "idle",
            }));
          }, 1200);
        } catch (e) {
          if (saveSeqRef.current[iso] !== nextSeq) return;
          console.error("Save error", { iso, error: e });
          setSaveStatusByDate((prev) => ({
            ...prev,
            [iso]: "error",
          }));
        }
      }, 700);
    },
    [accessCode],
  );

  return (
    <>
      <PlannerShell
        topBar={
          <TopBar
            monthYear={monthYear}
            isoWeek={isoWeek}
            onPrevWeek={() => setSelectedWeekDate((d) => addDays(d, -7))}
            onNextWeek={() => setSelectedWeekDate((d) => addDays(d, 7))}
            onOpenCalendar={() => setCalendarOpen(true)}
          />
        }
        leftPage={
          <div key={weekStartIso} className="anim-week grid h-full min-h-0 grid-rows-[1fr_1fr_1fr] gap-3">
            {weekDays.slice(0, 3).map((date) => {
              const iso = formatISODate(date) as IsoDate;
              return (
                <DayCard
                  key={iso}
                  date={date}
                  side="left"
                  isToday={iso === todayIso}
                  value={notesByDate[iso] ?? ""}
                  lines={11}
                  maxCharsPerLine={28}
                  saveStatus={saveStatusByDate[iso] ?? "idle"}
                  onChange={(next) => {
                    setNotesByDate((prev) => ({
                      ...prev,
                      [iso]: next,
                    }));
                    scheduleSave(iso, next);
                  }}
                />
              );
            })}
          </div>
        }
        rightPage={
          <div key={weekStartIso} className="anim-week grid h-full min-h-0 grid-rows-[1fr_1fr_0.74fr_0.74fr] gap-3">
            {weekDays.slice(3).map((date) => {
              const iso = formatISODate(date) as IsoDate;
              const isWeekend = date.getDay() === 0 || date.getDay() === 6;
              return (
                <DayCard
                  key={iso}
                  date={date}
                  side="right"
                  isToday={iso === todayIso}
                  value={notesByDate[iso] ?? ""}
                  lines={isWeekend ? 7 : 11}
                  maxCharsPerLine={isWeekend ? 24 : 28}
                  saveStatus={saveStatusByDate[iso] ?? "idle"}
                  onChange={(next) => {
                    setNotesByDate((prev) => ({
                      ...prev,
                      [iso]: next,
                    }));
                    scheduleSave(iso, next);
                  }}
                />
              );
            })}
          </div>
        }
      />

      <CalendarSheet
        open={calendarOpen}
        selectedDate={selectedWeekDate}
        noteDates={noteDates}
        onClose={() => setCalendarOpen(false)}
        onSelectDate={(d) => {
          setSelectedWeekDate(d);
          setCalendarOpen(false);
        }}
      />
    </>
  );
}

export default function Home() {
  return (
    <AccessGate>
      <PlannerWeek />
    </AccessGate>
  );
}
