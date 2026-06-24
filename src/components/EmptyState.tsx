"use client";

import { QUICK_PROMPTS } from "@/lib/constants";
import { Sparkles, WandSparkles } from "lucide-react";
import { motion } from "framer-motion";

type EmptyStateProps = {
  onSelectPrompt: (prompt: string) => void;
};

export default function EmptyState({ onSelectPrompt }: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto flex min-h-[48vh] w-full max-w-3xl flex-col items-center justify-center px-4 text-center"
    >
      <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-slate-950 text-brand-100 shadow-glow dark:bg-brand-500 dark:text-white">
        <Sparkles size={26} />
      </div>
      <h2 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">What should we solve?</h2>
      <p className="mt-3 max-w-lg text-sm leading-6 text-slate-600 dark:text-slate-300">
        Ask a question, attach an image, or dictate with voice. The app routes your request through the best available AI channel.
      </p>
      <div className="mt-8 grid w-full gap-3 sm:grid-cols-2">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onSelectPrompt(prompt)}
            className="group flex min-h-20 items-start gap-3 rounded-2xl border border-slate-200 bg-white/85 px-4 py-4 text-left text-sm font-medium text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-400 hover:text-slate-950 hover:shadow-soft dark:border-white/10 dark:bg-white/[0.07] dark:text-slate-200 dark:hover:border-brand-400 dark:hover:text-white"
          >
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-500 group-hover:text-white dark:bg-brand-400/10 dark:text-brand-100">
              <WandSparkles size={16} />
            </span>
            <span>{prompt}</span>
          </button>
        ))}
      </div>
    </motion.div>
  );
}
