type TopBarProps = {
  monthYear: string;
  isoWeek: number;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onOpenCalendar: () => void;
};

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="pressable grid h-11 w-11 select-none place-items-center rounded-full border border-black/10 bg-[var(--blur-bg)] text-[18px] font-semibold text-[var(--text-primary)] shadow-sm backdrop-blur"
    >
      {children}
    </button>
  );
}

function CalendarIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 2v3M16 2v3" />
      <path d="M3 9h18" />
      <path d="M5 5h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />
    </svg>
  );
}

export function TopBar({
  monthYear,
  isoWeek,
  onPrevWeek,
  onNextWeek,
  onOpenCalendar,
}: TopBarProps) {
  return (
    <div className="sticky top-0 z-40 -mx-2 px-2 pt-[calc(env(safe-area-inset-top)+8px)]">
      <div className="rounded-3xl border border-black/10 bg-[var(--blur-bg)] shadow-sm backdrop-blur">
        <div className="flex items-center justify-between gap-3 px-3 py-2">
          <IconButton label="Календарь" onClick={onOpenCalendar}>
            <CalendarIcon />
          </IconButton>

          <div className="min-w-0 flex-1 text-center">
            <div className="truncate text-[17px] font-semibold leading-5 text-[var(--text-primary)]">
              {monthYear}
            </div>
            <div className="text-[13px] font-medium leading-4 text-[var(--text-secondary)]">
              Неделя {isoWeek}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <IconButton label="Предыдущая неделя" onClick={onPrevWeek}>
              ←
            </IconButton>
            <IconButton label="Следующая неделя" onClick={onNextWeek}>
              →
            </IconButton>
          </div>
        </div>
        <div className="h-px bg-black/5" />
      </div>
    </div>
  );
}
