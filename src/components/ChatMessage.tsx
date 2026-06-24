"use client";

import { formatTime } from "@/lib/utils";
import type { ChatMessage as ChatMessageType } from "@/types/chat";
import { Bot, Check, Clipboard, Cpu, Share2, UserRound } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type ChatMessageProps = {
  message: ChatMessageType;
};

export default function ChatMessage({ message }: ChatMessageProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";

  async function copyAnswer() {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  async function shareAnswer() {
    if (navigator.share) {
      await navigator.share({ title: "AI Assistant response", text: message.content });
      return;
    }

    await copyAnswer();
  }

  const fallbackCount = message.providerAttempts?.filter((attempt) => attempt.status !== "success").length ?? 0;

  return (
    <article className={`flex w-full ${isUser ? "justify-end" : "justify-start"}`}>
      <div className={`flex max-w-[92%] gap-3 sm:max-w-[80%] ${isUser ? "flex-row-reverse" : ""}`}>
        <div
          className={
            isUser
              ? "grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-950 text-white shadow-sm dark:bg-white dark:text-slate-950"
              : "grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-500 text-white shadow-glow"
          }
        >
          {isUser ? <UserRound size={17} /> : <Bot size={18} />}
        </div>
        <div className={`${isUser ? "items-end" : "items-start"} flex min-w-0 flex-col gap-2`}>
          <div
            className={
              isUser
                ? "rounded-2xl rounded-tr-md bg-slate-950 px-4 py-3 text-white shadow-sm dark:bg-white dark:text-slate-950"
                : "rounded-2xl rounded-tl-md border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-sm dark:border-white/10 dark:bg-white/[0.07] dark:text-white"
            }
          >
          {message.image ? (
            <div className="relative mb-3 h-44 w-56 overflow-hidden rounded-xl border border-white/20 bg-slate-100 dark:bg-slate-900">
              <Image src={message.image} alt="Uploaded image" fill sizes="224px" className="object-cover" />
            </div>
          ) : null}

          {isUser ? (
            <p className="whitespace-pre-wrap text-sm leading-6">{message.content || "Analyze this image."}</p>
          ) : (
            <>
              {message.provider ? (
                <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-300">
                  <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-1 dark:border-white/10 dark:bg-white/10">
                    <Cpu size={13} />
                    <span className="truncate">
                      {message.provider}
                      {message.model ? ` / ${message.model}` : ""}
                    </span>
                  </span>
                  {fallbackCount > 0 ? (
                    <span className="rounded-full bg-amber-100 px-2 py-1 text-amber-800 dark:bg-amber-400/15 dark:text-amber-100">
                      {fallbackCount} fallback {fallbackCount === 1 ? "try" : "tries"}
                    </span>
                  ) : null}
                </div>
              ) : null}
              <div className="prose prose-sm max-w-none dark:prose-invert prose-pre:bg-slate-950 prose-pre:text-slate-50 prose-code:before:content-none prose-code:after:content-none">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
              </div>
            </>
          )}
          </div>

          <div className={`flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 ${isUser ? "flex-row-reverse" : ""}`}>
            <time>{formatTime(message.createdAt)}</time>
            {!isUser ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={copyAnswer}
                  aria-label="Copy answer"
                  title="Copy answer"
                  className="grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-200 dark:hover:bg-white/10"
                >
                  {copied ? <Check size={15} /> : <Clipboard size={15} />}
                </button>
                <button
                  type="button"
                  onClick={shareAnswer}
                  aria-label="Share answer"
                  title="Share answer"
                  className="grid h-8 w-8 place-items-center rounded-lg hover:bg-slate-200 dark:hover:bg-white/10"
                >
                  <Share2 size={15} />
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
