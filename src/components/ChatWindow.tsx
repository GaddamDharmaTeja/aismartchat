"use client";

import type { ChatMessage as ChatMessageType } from "@/types/chat";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef } from "react";
import ChatMessage from "./ChatMessage";
import EmptyState from "./EmptyState";
import LoadingAnimation from "./LoadingAnimation";

type ChatWindowProps = {
  messages: ChatMessageType[];
  loading: boolean;
  onSelectPrompt: (prompt: string) => void;
};

export default function ChatWindow({ messages, loading, onSelectPrompt }: ChatWindowProps) {
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  if (messages.length === 0 && !loading) {
    return <EmptyState onSelectPrompt={onSelectPrompt} />;
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 overflow-y-auto px-4 py-6">
      <AnimatePresence initial={false}>
        {messages.map((message) => (
          <motion.div
            key={message.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            <ChatMessage message={message} />
          </motion.div>
        ))}
      </AnimatePresence>
      {loading ? <LoadingAnimation /> : null}
      <div ref={endRef} />
    </div>
  );
}
