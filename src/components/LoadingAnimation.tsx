import { motion } from "framer-motion";

export default function LoadingAnimation() {
  return (
    <div className="ml-12 flex w-fit items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm dark:border-white/10 dark:bg-white/[0.07] dark:text-slate-300">
      <div className="flex gap-1">
        {[0, 1, 2].map((dot) => (
          <motion.span
            key={dot}
            className="h-2 w-2 rounded-full bg-brand-500"
            animate={{ y: [0, -5, 0], opacity: [0.45, 1, 0.45] }}
            transition={{ duration: 0.8, repeat: Infinity, delay: dot * 0.12 }}
          />
        ))}
      </div>
      <span>AI is thinking...</span>
    </div>
  );
}
