import { useRef } from "react";

import { DayTab } from "@/components/DayTab";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

type DayCardProps = {
  date: Date;
  side: "left" | "right";
  isToday?: boolean;
  value: string;
  onChange: (next: string) => void;
  saveStatus?: SaveStatus;
  lines?: number;
  maxCharsPerLine?: number;
};

export function DayCard({
  date,
  side,
  isToday = false,
  value,
  onChange,
  saveStatus = "idle",
  lines = 10,
  maxCharsPerLine = 24,
}: DayCardProps) {
  const statusLabel =
    saveStatus === "saving"
      ? "Сохранение…"
      : saveStatus === "saved"
        ? "Сохранено"
        : saveStatus === "error"
          ? "Ошибка"
          : null;

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const focusLine = (idx: number) => {
    const el = inputRefs.current[idx];
    if (!el) return;
    el.focus();
    const len = el.value.length;
    try {
      el.setSelectionRange(len, len);
    } catch {
      // ignore
    }
  };

  const focusLineAt = (idx: number, caretPos: number) => {
    const el = inputRefs.current[idx];
    if (!el) return;
    el.focus();
    try {
      el.setSelectionRange(caretPos, caretPos);
    } catch {
      // ignore
    }
  };

  const tryFormatTimePrefix = (raw: string): string | null => {
    if (!/^\d{4}$/u.test(raw)) return null;

    const hh = Number(raw.slice(0, 2));
    const mm = Number(raw.slice(2, 4));
    if (!Number.isInteger(hh) || !Number.isInteger(mm)) return null;
    if (hh < 0 || hh > 23) return null;
    if (mm < 0 || mm > 59) return null;

    const h = String(hh).padStart(2, "0");
    const m = String(mm).padStart(2, "0");
    return `${h}:${m} - `;
  };

  const lineValues = value.split("\n");

  const applyLineEdit = (idx: number, rawNextValue: string): number | null => {
    if (rawNextValue.includes("\n")) {
      const parts = rawNextValue.split(/\r?\n/u);
      const next = lineValues.slice(0);
      let i = idx;
      for (const part of parts) {
        if (i >= lines) break;
        next[i] = part.slice(0, maxCharsPerLine);
        i += 1;
      }
      onChange(next.slice(0, lines).join("\n"));
      return Math.min(idx + parts.length, lines - 1);
    }

    const next = lineValues.slice(0);
    let currentIdx = idx;
    let remaining = rawNextValue;

    while (currentIdx < lines) {
      if (remaining.length <= maxCharsPerLine) {
        next[currentIdx] = remaining;
        break;
      }

      const slice = remaining.slice(0, maxCharsPerLine + 1);
      const lastSpace = slice.lastIndexOf(" ");
      const cutAt = lastSpace > 8 ? lastSpace : maxCharsPerLine;
      const head = remaining.slice(0, cutAt).trimEnd();
      const tail = remaining.slice(cutAt).trimStart();

      next[currentIdx] = head;
      remaining = tail;
      currentIdx += 1;

      if (!remaining) break;
    }

    onChange(next.slice(0, lines).join("\n"));

    if (rawNextValue.length > maxCharsPerLine) {
      return Math.min(idx + 1, lines - 1);
    }
    return null;
  };

  return (
    <div className="relative h-full min-h-[110px] anim-card">
      <DayTab date={date} side={side} variant={isToday ? "today" : "default"} />
      <div className="paper-sheet relative flex h-full min-h-0 flex-col overflow-hidden rounded-[18px] p-2 shadow-[0_10px_22px_rgba(0,0,0,0.10)]">
        <div className="paper-lines absolute inset-2 rounded-[14px]" />
        <div className="paper-editor relative z-10 min-h-0 flex-1 rounded-[14px] px-2 py-2">
          {Array.from({ length: lines }, (_, idx) => (
            <input
              key={idx}
              value={lineValues[idx] ?? ""}
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              onChange={(e) => {
                const raw = e.target.value;
                const caret = e.target.selectionStart ?? raw.length;
                const caretEnd = e.target.selectionEnd ?? raw.length;

                const formatted = tryFormatTimePrefix(raw);
                if (formatted && caret === raw.length && caretEnd === raw.length) {
                  applyLineEdit(idx, formatted);
                  requestAnimationFrame(() => focusLineAt(idx, formatted.length));
                  return;
                }

                const focusIdx = applyLineEdit(idx, raw);
                if (focusIdx !== null && focusIdx !== idx) {
                  requestAnimationFrame(() => focusLine(focusIdx));
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  focusLine(Math.min(idx + 1, lines - 1));
                  return;
                }
                if (e.key === "Backspace") {
                  const el = e.currentTarget;
                  const atStart =
                    (el.selectionStart ?? 0) === 0 && (el.selectionEnd ?? 0) === 0;
                  if (idx > 0 && (el.value.length === 0 || atStart)) {
                    e.preventDefault();
                    focusLine(idx - 1);
                    return;
                  }
                }
                if (e.key === "Tab") {
                  e.preventDefault();
                  if (e.shiftKey) {
                    focusLine(Math.max(idx - 1, 0));
                  } else {
                    focusLine(Math.min(idx + 1, lines - 1));
                  }
                }
              }}
              className="paper-line relative z-10 block h-[22px] w-full bg-transparent text-[13px] leading-[22px] text-[var(--text-primary)] outline-none"
              inputMode="text"
              autoCapitalize="sentences"
              autoCorrect="on"
              spellCheck
            />
          ))}
        </div>
        <div
          className={[
            "pointer-events-none absolute bottom-2 right-2 z-20 rounded-full border border-black/5 bg-white/75 px-2 py-0.5 text-[11px] font-medium text-zinc-700 shadow-sm backdrop-blur transition-opacity duration-200",
            statusLabel ? "opacity-100" : "opacity-0",
          ].join(" ")}
        >
          {statusLabel ?? ""}
        </div>
      </div>
    </div>
  );
}
