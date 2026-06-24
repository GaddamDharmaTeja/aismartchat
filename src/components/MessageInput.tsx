"use client";

import ImageUpload from "@/components/ImageUpload";
import SubmitButton from "@/components/SubmitButton";
import VoiceRecorder from "@/components/VoiceRecorder";
import { Paperclip } from "lucide-react";
import { FormEvent, KeyboardEvent } from "react";

type MessageInputProps = {
  value: string;
  image: string | null;
  loading: boolean;
  onChange: (value: string) => void;
  onImageChange: (value: string | null) => void;
  onSubmit: () => void;
  onError: (message: string) => void;
};

export default function MessageInput({
  value,
  image,
  loading,
  onChange,
  onImageChange,
  onSubmit,
  onError
}: MessageInputProps) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      onSubmit();
    }
  }

  return (
    <form onSubmit={submit} className="sticky bottom-0 z-20 border-t border-slate-200/80 bg-white/75 px-4 py-4 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/65">
      <div className="mx-auto w-full max-w-4xl rounded-2xl border border-slate-200 bg-white p-2 shadow-soft dark:border-white/10 dark:bg-white/[0.08]">
        {image ? (
          <div className="mb-2 flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">
            <Paperclip size={14} className="mt-0.5 shrink-0" />
            <span>Image attached. Image reading needs Gemini API or a vision-capable Ollama model.</span>
          </div>
        ) : null}
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask anything..."
          rows={2}
          className="max-h-36 min-h-16 w-full resize-none rounded-xl border-0 bg-transparent px-3 py-2 text-sm leading-6 text-slate-950 outline-none placeholder:text-slate-400 dark:text-white"
        />
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-1 pt-2 dark:border-white/10">
          <div className="flex items-center gap-2">
            <ImageUpload image={image} onImageChange={onImageChange} onError={onError} />
            <VoiceRecorder
              onError={onError}
              onTranscript={(transcript) => {
                if (transcript) onChange(value ? `${value} ${transcript}` : transcript);
              }}
            />
          </div>
          <SubmitButton disabled={loading || (!value.trim() && !image)} loading={loading} />
        </div>
      </div>
    </form>
  );
}
