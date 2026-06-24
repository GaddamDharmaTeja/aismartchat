import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function formatTime(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(value));
}

export function buildConversationTitle(message: string) {
  const trimmed = message.trim();
  if (!trimmed) return "Image conversation";
  return trimmed.length > 42 ? `${trimmed.slice(0, 42)}...` : trimmed;
}

export function stripDataUrlPrefix(dataUrl: string) {
  const [, payload] = dataUrl.split(",");
  return payload ?? dataUrl;
}

export function getImageMimeType(dataUrl: string) {
  const match = dataUrl.match(/^data:(.+);base64,/);
  return match?.[1] ?? "image/jpeg";
}
