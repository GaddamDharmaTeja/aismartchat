"use client";

import { APP_NAME } from "@/lib/constants";
import { Bot, Moon, ShieldCheck, Sun } from "lucide-react";
import Link from "next/link";

type HeaderProps = {
  isDark: boolean;
  onToggleTheme: () => void;
};

export default function Header({ isDark, onToggleTheme }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/70 bg-white/75 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/70">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 lg:px-6">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-950 text-white shadow-glow dark:bg-brand-500">
            <Bot size={22} />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-slate-950 dark:text-white">{APP_NAME}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">Smart fallback chat workspace</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-100 sm:inline-flex">
            <ShieldCheck size={15} />
            Auto channel
          </div>
          <Link
            href="/terms"
            className="hidden rounded-full px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-white/10 sm:inline-flex"
          >
            Terms
          </Link>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            title="Toggle theme"
            className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-100 dark:border-white/10 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </div>
    </header>
  );
}
