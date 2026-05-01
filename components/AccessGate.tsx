"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

const AccessCodeContext = createContext<string | null>(null);

export function useAccessCode(): string {
  const value = useContext(AccessCodeContext);
  if (value === null) {
    throw new Error("useAccessCode must be used within <AccessGate />");
  }
  return value;
}

type AccessGateProps = {
  storageKey?: string;
  children: React.ReactNode;
};

export function AccessGate({ storageKey = "accessCode", children }: AccessGateProps) {
  const [hydrated, setHydrated] = useState(false);
  const [accessCode, setAccessCode] = useState<string>("");
  const [input, setInput] = useState("");

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const saved = window.localStorage.getItem(storageKey);
        if (saved) setAccessCode(saved);
      } catch {
        // ignore
      } finally {
        setHydrated(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  const locked = useMemo(() => hydrated && !accessCode, [hydrated, accessCode]);

  if (!hydrated) {
    return (
      <div className="wood-bg min-h-dvh grid place-items-center px-4">
        <div className="rounded-3xl border border-white/40 bg-white/70 px-5 py-4 text-sm font-medium text-zinc-900 shadow-sm backdrop-blur">
          Загрузка…
        </div>
      </div>
    );
  }

  if (!locked) {
    return (
      <AccessCodeContext.Provider value={accessCode}>
        {children}
      </AccessCodeContext.Provider>
    );
  }

  return (
    <div className="wood-bg min-h-dvh text-zinc-900">
      <div className="mx-auto flex h-dvh w-full max-w-[520px] flex-col px-4 py-8">
        <div className="notebook-frame mt-4 flex-1 rounded-[28px] p-4 shadow-[0_16px_48px_rgba(0,0,0,0.18)]">
          <div className="page-surface h-full rounded-[22px] p-5">
            <div className="flex h-full flex-col items-center justify-center gap-5">
              <div className="text-center">
                <div className="text-xl font-semibold tracking-tight">Доступ к ежедневнику</div>
                <div className="mt-1 text-sm text-zinc-600">
                  Введите код доступа, чтобы открыть заметки.
                </div>
              </div>

              <div className="w-full max-w-sm">
                <label className="sr-only" htmlFor="access-code">
                  Код доступа
                </label>
                <input
                  id="access-code"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  type="password"
                  inputMode="text"
                  autoComplete="one-time-code"
                  className="w-full rounded-2xl border border-black/10 bg-white/80 px-4 py-3 text-base font-medium text-zinc-900 shadow-sm outline-none ring-0 placeholder:text-zinc-400 focus:border-black/20"
                  placeholder="Код доступа"
                />

                <button
                  type="button"
                  onClick={() => {
                    const trimmed = input.trim();
                    if (!trimmed) return;
                    try {
                      window.localStorage.setItem(storageKey, trimmed);
                    } catch {
                      // ignore
                    }
                    setAccessCode(trimmed);
                  }}
                  className="mt-3 w-full rounded-2xl bg-zinc-900 px-4 py-3 text-base font-semibold text-white shadow-sm hover:bg-zinc-800 active:bg-zinc-950"
                >
                  Открыть
                </button>

                <div className="mt-3 text-center text-xs text-zinc-500">
                  Код сохраняется на этом устройстве.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
