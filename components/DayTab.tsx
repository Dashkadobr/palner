import { formatISODate } from "@/lib/dates";

type DayTabProps = {
  date: Date;
  side: "left" | "right";
  variant?: "default" | "today";
};

function formatDayNumber(date: Date): string {
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric" }).format(date);
}

function formatWeekdayShort(date: Date): string {
  const raw = new Intl.DateTimeFormat("ru-RU", { weekday: "short" }).format(date);
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function DayTab({ date, side, variant = "default" }: DayTabProps) {
  const weekday = formatWeekdayShort(date);
  const dayNumber = formatDayNumber(date);

  return (
    <div
      className={[
        "day-tab absolute top-4 z-10",
        side === "left"
          ? "-left-[38px] rounded-l-xl"
          : "-right-[38px] rounded-r-xl",
        variant === "today" ? "day-tab--today" : "",
      ].join(" ")}
    >
      <div className="flex flex-col items-center justify-center px-2.5 py-2">
        <div className="text-[13px] font-semibold leading-4">{weekday}</div>
        <div className="text-[17px] font-bold leading-5">{dayNumber}</div>
        <div className="mt-1 text-xs opacity-80">↗</div>
      </div>

      <span className="sr-only">{formatISODate(date)}</span>
    </div>
  );
}
