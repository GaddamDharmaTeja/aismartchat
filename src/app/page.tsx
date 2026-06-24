"use client";

import ChatWindow from "@/components/ChatWindow";
import Header from "@/components/Header";
import MessageInput from "@/components/MessageInput";
import { CHAT_STORAGE_KEY, PROJECT_STORAGE_KEY, THEME_STORAGE_KEY } from "@/lib/constants";
import { buildConversationTitle, createId } from "@/lib/utils";
import type { AiProviderAttempt, AiResponse, ChatConversation, ChatMessage, ChatProject } from "@/types/chat";
import { Activity, CheckCircle2, Folder, FolderPlus, Menu, MessageSquarePlus, Trash2, X, Zap } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const DEFAULT_PROJECT_ID = "general";
const DEFAULT_PROJECT_NAME = "General";

export default function Home() {
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [projects, setProjects] = useState<ChatProject[]>([
    { id: DEFAULT_PROJECT_ID, name: DEFAULT_PROJECT_NAME, createdAt: new Date().toISOString() }
  ]);
  const [activeProjectId, setActiveProjectId] = useState(DEFAULT_PROJECT_ID);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [providerAttempts, setProviderAttempts] = useState<AiProviderAttempt[]>([]);

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === activeId) ?? null,
    [activeId, conversations]
  );
  const activeProject = projects.find((project) => project.id === activeProjectId) ?? projects[0];
  const projectConversations = conversations.filter(
    (conversation) => (conversation.projectId ?? DEFAULT_PROJECT_ID) === activeProjectId
  );
  const messages = activeConversation?.messages ?? [];

  useEffect(() => {
    const stored = localStorage.getItem(CHAT_STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as ChatConversation[];
        const migrated = parsed.map((conversation) => ({
          ...conversation,
          projectId: conversation.projectId ?? DEFAULT_PROJECT_ID,
          projectName: conversation.projectName ?? DEFAULT_PROJECT_NAME
        }));
        setConversations(migrated);
        setActiveId(migrated[0]?.id ?? null);
      } catch {
        localStorage.removeItem(CHAT_STORAGE_KEY);
      }
    }

    const storedProjects = localStorage.getItem(PROJECT_STORAGE_KEY);
    if (storedProjects) {
      try {
        const parsed = JSON.parse(storedProjects) as ChatProject[];
        setProjects(ensureDefaultProject(parsed));
      } catch {
        localStorage.removeItem(PROJECT_STORAGE_KEY);
      }
    }

    const theme = localStorage.getItem(THEME_STORAGE_KEY);
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    setTheme(theme === "dark" || (!theme && prefersDark));

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(conversations));
    }
  }, [conversations, hydrated]);

  useEffect(() => {
    if (hydrated) {
      localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(projects));
    }
  }, [projects, hydrated]);

  function setTheme(value: boolean) {
    setIsDark(value);
    document.documentElement.classList.toggle("dark", value);
    localStorage.setItem(THEME_STORAGE_KEY, value ? "dark" : "light");
  }

  function startNewChat() {
    setActiveId(null);
    setInput("");
    setImage(null);
    setError(null);
    setProviderAttempts([]);
    setHistoryOpen(false);
  }

  function selectProject(projectId: string) {
    setActiveProjectId(projectId);
    const firstConversation = conversations.find(
      (conversation) => (conversation.projectId ?? DEFAULT_PROJECT_ID) === projectId
    );
    setActiveId(firstConversation?.id ?? null);
    setHistoryOpen(false);
  }

  function createProject() {
    const name = window.prompt("Project name");
    const trimmed = name?.trim();
    if (!trimmed) return;

    const project: ChatProject = {
      id: createId(),
      name: trimmed.slice(0, 32),
      createdAt: new Date().toISOString()
    };
    setProjects((current) => [...current, project]);
    setActiveProjectId(project.id);
    setActiveId(null);
    setHistoryOpen(false);
  }

  function upsertConversation(userMessage: ChatMessage, assistantMessage?: ChatMessage) {
    const now = new Date().toISOString();
    setConversations((current) => {
      if (!activeId) {
        const conversation: ChatConversation = {
          id: createId(),
          projectId: activeProject?.id ?? DEFAULT_PROJECT_ID,
          projectName: activeProject?.name ?? DEFAULT_PROJECT_NAME,
          title: buildConversationTitle(userMessage.content),
          messages: assistantMessage ? [userMessage, assistantMessage] : [userMessage],
          updatedAt: now
        };
        setActiveId(conversation.id);
        return [conversation, ...current];
      }

      return current.map((conversation) =>
        conversation.id === activeId
          ? {
              ...conversation,
              messages: assistantMessage
                ? [...conversation.messages, userMessage, assistantMessage]
                : [...conversation.messages, userMessage],
              updatedAt: now
            }
          : conversation
      );
    });
  }

  function replacePendingConversation(userMessageId: string, assistantMessage: ChatMessage) {
    setConversations((current) =>
      current.map((conversation) =>
        conversation.messages.some((message) => message.id === userMessageId)
          ? {
              ...conversation,
              messages: [...conversation.messages, assistantMessage],
              updatedAt: assistantMessage.createdAt
            }
          : conversation
      )
    );
  }

  async function sendMessage() {
    const message = input.trim();
    if (!message && !image) {
      setError("Please enter a message or attach an image.");
      return;
    }

    setError(null);
    setLoading(true);
    setProviderAttempts([]);
    const userMessage: ChatMessage = {
      id: createId(),
      role: "user",
      content: message,
      image,
      createdAt: new Date().toISOString()
    };

    upsertConversation(userMessage);
    setInput("");
    setImage(null);

    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, image, audio: null })
      });
      const data = (await response.json()) as AiResponse | { success: false; error: string; attempts?: AiResponse["attempts"] };

      if (!response.ok || !data.success) {
        if ("attempts" in data && data.attempts) {
          setProviderAttempts(data.attempts);
        }
        throw new Error("error" in data ? data.error : "The AI provider could not answer right now.");
      }

      setProviderAttempts(data.attempts);
      replacePendingConversation(userMessage.id, {
        id: createId(),
        role: "assistant",
        content: data.answer,
        provider: data.provider,
        model: data.model,
        providerAttempts: data.attempts,
        createdAt: new Date().toISOString()
      });
    } catch (caught) {
      const messageText =
        caught instanceof TypeError
          ? "Network error. Please check your connection or local AI server."
          : caught instanceof Error
            ? caught.message
            : "Something went wrong.";
      setError(messageText);
      replacePendingConversation(userMessage.id, {
        id: createId(),
        role: "assistant",
        content: `I could not complete that request.\n\n${messageText}`,
        createdAt: new Date().toISOString()
      });
    } finally {
      setLoading(false);
    }
  }

  function deleteConversation(id: string) {
    setConversations((current) => current.filter((conversation) => conversation.id !== id));
    if (activeId === id) setActiveId(null);
  }

  function clearHistory() {
    setConversations((current) =>
      current.filter((conversation) => (conversation.projectId ?? DEFAULT_PROJECT_ID) !== activeProjectId)
    );
    setActiveId(null);
    setHistoryOpen(false);
  }

  return (
    <main className="flex min-h-screen flex-col text-slate-950 dark:text-white">
      <Header isDark={isDark} onToggleTheme={() => setTheme(!isDark)} />

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-4 overflow-hidden px-3 py-4 lg:px-6">
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-80 bg-slate-950 p-4 pt-20 text-white shadow-soft transition-transform dark:border dark:border-white/10 md:static md:z-0 md:block md:translate-x-0 md:rounded-3xl md:pt-4 md:shadow-soft ${
            historyOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">Conversations</h2>
              <p className="text-xs text-slate-400">Project-wise history</p>
            </div>
            <button
              type="button"
              onClick={() => setHistoryOpen(false)}
              aria-label="Close history"
              className="grid h-9 w-9 place-items-center rounded-xl text-slate-300 hover:bg-white/10 md:hidden"
            >
              <X size={18} />
            </button>
          </div>
          <button
            type="button"
            onClick={startNewChat}
            className="mb-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white shadow-glow transition hover:bg-brand-600"
          >
            <MessageSquarePlus size={17} />
            New chat
          </button>
          <div className="mb-4 rounded-2xl border border-white/10 bg-white/5 p-2">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Projects</span>
              <button
                type="button"
                onClick={createProject}
                aria-label="New project"
                title="New project"
                className="grid h-8 w-8 place-items-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <FolderPlus size={16} />
              </button>
            </div>
            <div className="space-y-1">
              {projects.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => selectProject(project.id)}
                  className={`flex h-10 w-full items-center gap-2 rounded-xl px-3 text-left text-sm font-medium transition ${
                    project.id === activeProjectId ? "bg-white text-slate-950" : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Folder size={16} />
                  <span className="min-w-0 flex-1 truncate">{project.name}</span>
                  <span className="text-xs opacity-70">
                    {
                      conversations.filter(
                        (conversation) => (conversation.projectId ?? DEFAULT_PROJECT_ID) === project.id
                      ).length
                    }
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">{activeProject?.name ?? DEFAULT_PROJECT_NAME}</span>
            <span className="text-xs text-slate-500">{projectConversations.length} chats</span>
          </div>
          <div className="max-h-[calc(100vh-22rem)] space-y-2 overflow-y-auto pr-1">
            {projectConversations.map((conversation) => (
              <div
                key={conversation.id}
                className={`group flex items-center gap-2 rounded-xl border p-2 transition ${
                  conversation.id === activeId
                    ? "border-brand-400/70 bg-brand-400/15"
                    : "border-transparent hover:bg-white/10"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveId(conversation.id);
                    setHistoryOpen(false);
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-sm font-medium text-white">{conversation.title}</p>
                  <p className="text-xs text-slate-400">{conversation.messages.length} messages</p>
                </button>
                <button
                  type="button"
                  onClick={() => deleteConversation(conversation.id)}
                  aria-label="Delete chat"
                  title="Delete chat"
                  className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 opacity-100 hover:bg-red-500/15 hover:text-red-200 md:opacity-0 md:group-hover:opacity-100"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
          {projectConversations.length > 0 ? (
            <button
              type="button"
              onClick={clearHistory}
              className="mt-4 h-10 w-full rounded-xl border border-white/10 text-sm font-semibold text-slate-300 hover:bg-white/10"
            >
              Clear project history
            </button>
          ) : null}
        </aside>

        {historyOpen ? <button aria-label="Close history overlay" className="fixed inset-0 z-30 bg-black/30 md:hidden" onClick={() => setHistoryOpen(false)} /> : null}

        <section className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-3xl border border-white/70 bg-white/72 shadow-soft backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/55">
          <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3 dark:border-white/10 md:hidden">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold dark:border-white/10 dark:bg-white/10"
            >
              <Menu size={17} />
              Projects
            </button>
            <button type="button" onClick={startNewChat} className="text-sm font-semibold text-brand-700 dark:text-brand-100">
              New chat
            </button>
          </div>

          {error ? (
            <div className="mx-auto mt-4 w-[calc(100%-2rem)] max-w-4xl rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-100">
              {error}
            </div>
          ) : null}

          <div className="mx-auto mt-4 w-[calc(100%-2rem)] max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/80 dark:border-white/10 dark:bg-white/5">
            <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-950 text-brand-100 shadow-glow dark:bg-brand-500 dark:text-white">
                  {loading ? <Activity size={18} className="animate-pulse" /> : <Zap size={18} />}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {loading ? "Finding an AI channel" : "AI channel fallback is active"}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {image
                      ? "Image mode uses Gemini or a vision-capable Ollama model; text-only channels are skipped."
                      : "Ollama first, then no-key Pollinations, then configured API-key providers."}
                  </p>
                </div>
              </div>

              {providerAttempts.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {providerAttempts.map((attempt) => (
                    <span
                      key={`${attempt.provider}-${attempt.status}`}
                      title={attempt.reason}
                      className={`inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
                        attempt.status === "success"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-100"
                          : attempt.status === "failed"
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-400/15 dark:text-rose-100"
                            : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                      }`}
                    >
                      {attempt.status === "success" ? <CheckCircle2 size={13} /> : null}
                      <span className="truncate">{attempt.provider}</span>
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <ChatWindow
            messages={messages}
            loading={loading}
            onSelectPrompt={(prompt) => {
              setInput(prompt);
              setError(null);
            }}
          />
          <MessageInput
            value={input}
            image={image}
            loading={loading}
            onChange={setInput}
            onImageChange={setImage}
            onSubmit={sendMessage}
            onError={setError}
          />
        </section>
      </div>
    </main>
  );
}

function ensureDefaultProject(projects: ChatProject[]) {
  const hasDefault = projects.some((project) => project.id === DEFAULT_PROJECT_ID);
  const defaultProject = {
    id: DEFAULT_PROJECT_ID,
    name: DEFAULT_PROJECT_NAME,
    createdAt: new Date().toISOString()
  };

  return hasDefault ? projects : [defaultProject, ...projects];
}
