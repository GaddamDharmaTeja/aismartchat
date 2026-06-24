import { SendHorizontal } from "lucide-react";

type SubmitButtonProps = {
  disabled: boolean;
  loading: boolean;
};

export default function SubmitButton({ disabled, loading }: SubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 text-sm font-semibold text-white shadow-glow transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 dark:bg-brand-500 dark:hover:bg-brand-600 dark:disabled:bg-slate-700 dark:disabled:text-slate-400"
    >
      <SendHorizontal size={18} />
      <span>{loading ? "Asking..." : "Ask AI"}</span>
    </button>
  );
}
