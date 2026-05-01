type WeekNavigatorProps = {
  onPrevWeek: () => void;
  onNextWeek: () => void;
};

export function WeekNavigator({ onPrevWeek, onNextWeek }: WeekNavigatorProps) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onPrevWeek}
        className="rounded-xl border border-white/45 bg-white/85 px-3 py-2 text-sm font-semibold text-zinc-900 shadow-sm backdrop-blur hover:bg-white/95 active:bg-white"
      >
        Предыдущая
      </button>
      <button
        type="button"
        onClick={onNextWeek}
        className="rounded-xl border border-white/45 bg-white/85 px-3 py-2 text-sm font-semibold text-zinc-900 shadow-sm backdrop-blur hover:bg-white/95 active:bg-white"
      >
        Следующая
      </button>
    </div>
  );
}
