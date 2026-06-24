export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  image?: string | null;
  provider?: string;
  model?: string;
  providerAttempts?: AiProviderAttempt[];
  createdAt: string;
};

export type ChatConversation = {
  id: string;
  projectId?: string;
  projectName?: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: string;
};

export type ChatProject = {
  id: string;
  name: string;
  createdAt: string;
};

export type AiRequest = {
  message: string;
  image: string | null;
  audio: string | null;
};

export type AiProviderAttempt = {
  provider: string;
  model: string;
  status: "success" | "failed" | "skipped";
  reason?: string;
};

export type AiResponse = {
  success: true;
  answer: string;
  provider: string;
  model: string;
  attempts: AiProviderAttempt[];
};

export type AiErrorResponse = {
  success: false;
  error: string;
};
