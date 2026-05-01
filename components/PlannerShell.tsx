import type { ReactNode } from "react";

type PlannerShellProps = {
  topBar: ReactNode;
  leftPage: ReactNode;
  rightPage: ReactNode;
};

export function PlannerShell({
  topBar,
  leftPage,
  rightPage,
}: PlannerShellProps) {
  return (
    <div className="wood-bg min-h-dvh text-zinc-900">
      <div className="mx-auto flex h-dvh w-full max-w-[520px] flex-col px-2 pb-3 pt-2">
        {topBar}

        <div className="notebook-frame mt-3 flex-1 min-h-0 rounded-[28px] p-2 shadow-[0_18px_52px_rgba(0,0,0,0.18)]">
          <div className="notebook-spread relative h-full min-h-0 rounded-[22px] p-2">
            <div className="grid h-full min-h-0 grid-cols-2 gap-2">
              <div className="page-surface h-full min-h-0 overflow-visible rounded-[18px] p-2">
                {leftPage}
              </div>
              <div className="page-surface h-full min-h-0 overflow-visible rounded-[18px] p-2">
                {rightPage}
              </div>
            </div>
          </div>
        </div>

        <div className="pb-[calc(env(safe-area-inset-bottom)+6px)]" />
      </div>
    </div>
  );
}
