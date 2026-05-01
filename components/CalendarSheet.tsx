"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { addMonths, formatISODate, getStartOfMonth, isSameISODate } from "@/lib/dates";

type CalendarSheetProps = {
  open: boolean;
  selectedDate: Date;
  onClose: () => void;
  onSelectDate: (date: Date) => void;
  noteDates?: ReadonlySet<string>;
};

const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"] as const;

const MAX_FORWARD_MONTHS = 12 * 10; // 10 years вперед
const MAX_BACK_MONTHS = 12 * 3; // 3 года назад
const BATCH = 6;

function formatMonthTitle(date: Date): string {
  const base = new Intl.DateTimeFormat("ru-RU", {
    month: "short",
    year: "numeric",
  }).format(date);
  // "апр. 2026 г." -> "Апр. 2026"
  const trimmed = base.replace(/\s?г\.$/u, "").trim();
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function getMonthMatrix(month: Date): Array<Array<Date | null>> {
  const start = getStartOfMonth(month);
  const year = start.getFullYear();
  const m = start.getMonth();
  const daysInMonth = new Date(year, m + 1, 0).getDate();

  const jsDay = start.getDay(); // Sun=0..Sat=6
  const mondayIndex = (jsDay + 6) % 7; // Mon=0..Sun=6

  const cells: Array<Date | null> = [];
  for (let i = 0; i < mondayIndex; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(new Date(year, m, day, 12, 0, 0, 0));
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const rows: Array<Array<Date | null>> = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}

function MonthBlock({
  month,
  selectedDate,
  noteDates,
  onSelect,
}: {
  month: Date;
  selectedDate: Date;
  noteDates?: ReadonlySet<string>;
  onSelect: (date: Date) => void;
}) {
  const rows = getMonthMatrix(month);

  return (
    <div className="px-5 pb-6 pt-4">
      <div className="text-center text-3xl font-semibold tracking-tight text-zinc-900">
        {formatMonthTitle(month)}
      </div>

      <div className="mt-4 grid grid-cols-7 gap-2 text-center text-[12px] font-semibold text-zinc-600">
        {weekdays.map((w) => (
          <div key={w}>{w}</div>
        ))}
      </div>

      <div className="mt-2 space-y-2">
        {rows.map((row, rIdx) => (
          <div key={rIdx} className="grid grid-cols-7 gap-2">
            {row.map((d, cIdx) => {
              const isSelected = d ? isSameISODate(d, selectedDate) : false;
              const isWeekend = cIdx >= 5;
              return (
                <button
                  key={`${rIdx}-${cIdx}`}
                  type="button"
                  disabled={!d}
                  onClick={() => d && onSelect(d)}
                  className={[
                    "h-12 rounded-2xl text-center",
                    d ? "text-zinc-900" : "opacity-0",
                    isWeekend ? "text-zinc-400" : "",
                    isSelected ? "bg-zinc-200/80" : "bg-transparent",
                    d ? "active:bg-zinc-200/80" : "",
                  ].join(" ")}
                >
                  <div className="text-lg font-medium leading-6">{d ? d.getDate() : ""}</div>
                  <div
                    className={[
                      "mx-auto mt-1 h-2 w-2 rounded-full bg-zinc-300",
                      d && noteDates?.has(formatISODate(d)) ? "opacity-100" : "opacity-0",
                    ].join(" ")}
                  />
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CalendarSheet({
  open,
  selectedDate,
  onClose,
  onSelectDate,
  noteDates,
}: CalendarSheetProps) {
  const selectedMonth = useMemo(() => getStartOfMonth(selectedDate), [selectedDate]);
  const [months, setMonths] = useState<Date[]>([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const topSentinelRef = useRef<HTMLDivElement | null>(null);
  const bottomSentinelRef = useRef<HTMLDivElement | null>(null);
  const didInitialScrollRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    didInitialScrollRef.current = false;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const start = addMonths(selectedMonth, -2);
      const initial: Date[] = [];
      for (let i = 0; i < 6; i++) initial.push(addMonths(start, i));
      setMonths(initial);
    });
    return () => {
      cancelled = true;
    };
  }, [open, selectedMonth]);

  useEffect(() => {
    if (!open) return;
    if (didInitialScrollRef.current) return;
    if (!months.length) return;
    const container = scrollRef.current;
    if (!container) return;

    const key = `${selectedMonth.getFullYear()}-${String(selectedMonth.getMonth() + 1).padStart(2, "0")}`;
    const el = container.querySelector<HTMLElement>(`[data-month="${key}"]`);
    if (!el) return;

    requestAnimationFrame(() => {
      if (!scrollRef.current) return;
      el.scrollIntoView({ block: "start" });
      didInitialScrollRef.current = true;
    });
  }, [open, months.length, selectedMonth]);

  useEffect(() => {
    if (!open) return;
    if (!months.length) return;

    const top = topSentinelRef.current;
    const bottom = bottomSentinelRef.current;
    if (!top || !bottom) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;

          if (entry.target === bottom) {
            setMonths((prev) => {
              if (!prev.length) return prev;
              const last = prev[prev.length - 1];
              const maxLast = addMonths(selectedMonth, MAX_FORWARD_MONTHS);
              if (last.getTime() >= maxLast.getTime()) return prev;

              const next = prev.slice();
              for (let i = 1; i <= BATCH; i++) {
                const m = addMonths(last, i);
                if (m.getTime() > maxLast.getTime()) break;
                next.push(m);
              }
              return next;
            });
          }

          if (entry.target === top) {
            setMonths((prev) => {
              if (!prev.length) return prev;
              const first = prev[0];
              const minFirst = addMonths(selectedMonth, -MAX_BACK_MONTHS);
              if (first.getTime() <= minFirst.getTime()) return prev;

              const next: Date[] = [];
              for (let i = BATCH; i >= 1; i--) {
                const m = addMonths(first, -i);
                if (m.getTime() < minFirst.getTime()) continue;
                next.push(m);
              }
              return next.concat(prev);
            });
          }
        }
      },
      { root: null, rootMargin: "600px 0px", threshold: 0 },
    );

    observer.observe(top);
    observer.observe(bottom);
    return () => observer.disconnect();
  }, [open, months.length, selectedMonth]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label="Закрыть"
        onClick={onClose}
        className="anim-backdrop absolute inset-0 bg-black/35"
      />

      <div className="sheet absolute inset-x-0 bottom-0 mx-auto w-[min(520px,calc(100vw-16px))] overflow-hidden rounded-t-[28px] bg-white shadow-[0_-22px_80px_rgba(0,0,0,0.35)]">
        <div className="relative">
          <button
            type="button"
            aria-label="Закрыть"
            onClick={onClose}
            className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-2xl bg-zinc-100 text-zinc-700 active:bg-zinc-200"
          >
            ×
          </button>
        </div>

        <div
          ref={scrollRef}
          className="max-h-[85dvh] overflow-y-auto overscroll-contain pt-2"
        >
          <div ref={topSentinelRef} />
          {months.map((m, idx) => (
            <div
              key={m.toISOString()}
              data-month={`${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`}
            >
              <MonthBlock
                month={m}
                selectedDate={selectedDate}
                noteDates={noteDates}
                onSelect={onSelectDate}
              />
              {idx < months.length - 1 ? <div className="h-px bg-zinc-200" /> : null}
            </div>
          ))}
          <div ref={bottomSentinelRef} />
        </div>
      </div>
    </div>
  );
}
