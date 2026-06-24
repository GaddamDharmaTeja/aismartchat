import { getImageMimeType, stripDataUrlPrefix } from "@/lib/utils";
import type { AiProviderAttempt, AiRequest } from "@/types/chat";

type ProviderName = "ollama" | "pollinations" | "gemini" | "groq" | "huggingface" | "openrouter";

type ProviderResult = {
  answer: string;
  provider: string;
  model: string;
  attempts: AiProviderAttempt[];
};

const DEFAULT_PROMPT =
  "You are a helpful, concise AI assistant. Answer clearly, format code in markdown, tolerate minor typos in user messages, and be honest when you are uncertain.";
const DEFAULT_PROVIDER_ORDER: ProviderName[] = ["ollama", "pollinations", "gemini", "groq", "huggingface", "openrouter"];
const PROVIDER_LABELS: Record<ProviderName, string> = {
  ollama: "Ollama",
  pollinations: "Pollinations",
  gemini: "Google Gemini",
  groq: "Groq",
  huggingface: "Hugging Face",
  openrouter: "OpenRouter"
};

class ProviderConfigurationError extends Error {}

class ProviderCapabilityError extends Error {}

export class AiProviderError extends Error {
  attempts: AiProviderAttempt[];

  constructor(message: string, attempts: AiProviderAttempt[]) {
    super(message);
    this.name = "AiProviderError";
    this.attempts = attempts;
  }
}

export async function generateResponse(input: AiRequest): Promise<ProviderResult> {
  const attempts: AiProviderAttempt[] = [];

  for (const provider of getProviderOrder()) {
    const model = getProviderModel(provider);

    try {
      const result = await runProvider(provider, input);
      const successAttempt: AiProviderAttempt = {
        provider: PROVIDER_LABELS[provider],
        model,
        status: "success"
      };

      return {
        answer: result.answer,
        provider: PROVIDER_LABELS[provider],
        model,
        attempts: [...attempts, successAttempt]
      };
    } catch (error) {
      const skipped = error instanceof ProviderConfigurationError || error instanceof ProviderCapabilityError;
      attempts.push({
        provider: PROVIDER_LABELS[provider],
        model,
        status: skipped ? "skipped" : "failed",
        reason: getPublicError(error)
      });
    }
  }

  const failureSummary = attempts
    .map((attempt) => `${attempt.provider} (${attempt.status}${attempt.reason ? `: ${attempt.reason}` : ""})`)
    .join("; ");
  throw new AiProviderError(`No AI channel could complete the request. ${failureSummary}`, attempts);
}

async function runProvider(provider: ProviderName, input: AiRequest): Promise<{ answer: string }> {
  if (input.image && !supportsImageInput(provider)) {
    throw new ProviderCapabilityError(
      `${PROVIDER_LABELS[provider]} is text-only in this app. Configure Gemini or a vision-capable Ollama model for image reading.`
    );
  }

  switch (provider) {
    case "gemini":
      return generateWithGemini(input);
    case "pollinations":
      return generateWithPollinations(input);
    case "groq":
      return generateWithGroq(input);
    case "huggingface":
      return generateWithHuggingFace(input);
    case "openrouter":
      return generateWithOpenRouter(input);
    case "ollama":
    default:
      return generateWithOllama(input);
  }
}

async function generateWithPollinations(input: AiRequest): Promise<{ answer: string }> {
  const model = process.env.POLLINATIONS_MODEL ?? "openai";
  const response = await fetch("https://text.pollinations.ai/openai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: DEFAULT_PROMPT },
        { role: "user", content: buildUserPrompt(input) }
      ],
      temperature: 0.4,
      max_tokens: 900,
      stream: false
    })
  });

  await ensureOk(response, "Pollinations");

  const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return { answer: data.choices?.[0]?.message?.content?.trim() || "Pollinations did not return a response." };
}

async function generateWithOllama(input: AiRequest): Promise<{ answer: string }> {
  const baseUrl = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
  const model = process.env.OLLAMA_MODEL ?? "llama3";
  const prompt = buildPrompt(input);

  const body: Record<string, unknown> = {
    model,
    prompt,
    stream: false
  };

  if (input.image) {
    body.images = [stripDataUrlPrefix(input.image)];
  }

  const response = await fetch(`${baseUrl}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  await ensureOk(response, "Ollama");

  const data = (await response.json()) as { response?: string };
  return { answer: data.response?.trim() || "I could not generate a response." };
}

async function generateWithGemini(input: AiRequest): Promise<{ answer: string }> {
  const apiKey = requireEnv("GEMINI_API_KEY");
  const model = process.env.GEMINI_MODEL ?? "gemini-1.5-flash";
  const parts: Array<Record<string, unknown>> = [{ text: buildPrompt(input) }];

  if (input.image) {
    parts.push({
      inlineData: {
        mimeType: getImageMimeType(input.image),
        data: stripDataUrlPrefix(input.image)
      }
    });
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts }]
      })
    }
  );

  await ensureOk(response, "Gemini");

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const answer = data.candidates?.[0]?.content?.parts?.map((part) => part.text).join("\n").trim();
  return { answer: answer || "Gemini did not return a response." };
}

async function generateWithHuggingFace(input: AiRequest): Promise<{ answer: string }> {
  const token = requireEnv("HUGGINGFACE_TOKEN");
  const model = process.env.HUGGINGFACE_MODEL ?? "mistralai/Mistral-7B-Instruct-v0.3";

  const response = await fetch(`https://api-inference.huggingface.co/models/${model}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      inputs: buildPrompt(input),
      parameters: {
        max_new_tokens: 700,
        return_full_text: false
      }
    })
  });

  await ensureOk(response, "Hugging Face");

  const data = (await response.json()) as Array<{ generated_text?: string }> | { generated_text?: string };
  const answer = Array.isArray(data) ? data[0]?.generated_text : data.generated_text;
  return { answer: answer?.trim() || "HuggingFace did not return a response." };
}

async function generateWithGroq(input: AiRequest): Promise<{ answer: string }> {
  const apiKey = requireEnv("GROQ_API_KEY");
  const model = process.env.GROQ_MODEL ?? "llama-3.1-8b-instant";

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: DEFAULT_PROMPT },
        { role: "user", content: buildUserPrompt(input) }
      ],
      temperature: 0.4
    })
  });

  await ensureOk(response, "Groq");

  const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return { answer: data.choices?.[0]?.message?.content?.trim() || "Groq did not return a response." };
}

async function generateWithOpenRouter(input: AiRequest): Promise<{ answer: string }> {
  const apiKey = requireEnv("OPENROUTER_API_KEY");
  const model = process.env.OPENROUTER_MODEL ?? "meta-llama/llama-3.1-8b-instruct:free";

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.APP_URL ?? "http://localhost:3000",
      "X-Title": "AI Assistant"
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: DEFAULT_PROMPT },
        { role: "user", content: buildUserPrompt(input) }
      ],
      temperature: 0.4
    })
  });

  await ensureOk(response, "OpenRouter");

  const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return { answer: data.choices?.[0]?.message?.content?.trim() || "OpenRouter did not return a response." };
}

function buildPrompt(input: AiRequest) {
  return `${DEFAULT_PROMPT}\n\nUser request:\n${buildUserPrompt(input)}`;
}

function buildUserPrompt(input: AiRequest) {
  const message = input.message.trim();
  const imageNote = input.image
    ? "\n\nThe user attached an image. Read the visible content carefully. If text is blurry, rotated, cropped, or hard to read, say what you can identify and ask for a clearer image instead of guessing."
    : "";
  const audioNote = input.audio ? "\n\nThe user supplied audio content." : "";
  return `${message || "Please analyze the attached image."}${imageNote}${audioNote}`;
}

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new ProviderConfigurationError(`${name} is not configured.`);
  }
  return value;
}

function getProviderOrder(): ProviderName[] {
  const configured = process.env.AI_PROVIDER_ORDER;
  const providers = configured
    ? configured
        .split(",")
        .map((provider) => provider.trim().toLowerCase())
        .filter(Boolean)
    : [
        process.env.AI_PROVIDER?.trim().toLowerCase(),
        ...DEFAULT_PROVIDER_ORDER
      ].filter((provider): provider is string => Boolean(provider));

  const ordered = [...new Set(providers.filter(isProviderName))];
  return ordered.length > 0 ? ordered : DEFAULT_PROVIDER_ORDER;
}

function isProviderName(provider: string): provider is ProviderName {
  return DEFAULT_PROVIDER_ORDER.includes(provider as ProviderName);
}

function getProviderModel(provider: ProviderName) {
  switch (provider) {
    case "gemini":
      return process.env.GEMINI_MODEL ?? "gemini-1.5-flash";
    case "pollinations":
      return process.env.POLLINATIONS_MODEL ?? "openai";
    case "groq":
      return process.env.GROQ_MODEL ?? "llama-3.1-8b-instant";
    case "huggingface":
      return process.env.HUGGINGFACE_MODEL ?? "mistralai/Mistral-7B-Instruct-v0.3";
    case "openrouter":
      return process.env.OPENROUTER_MODEL ?? "meta-llama/llama-3.1-8b-instruct:free";
    case "ollama":
    default:
      return process.env.OLLAMA_MODEL ?? "llama3";
  }
}

function supportsImageInput(provider: ProviderName) {
  return provider === "gemini" || provider === "ollama";
}

async function ensureOk(response: Response, provider: string) {
  if (response.ok) return;

  let detail = "";
  try {
    const data = (await response.json()) as { error?: { message?: string } | string; message?: string };
    const error = typeof data.error === "string" ? data.error : data.error?.message;
    detail = error ?? data.message ?? "";
  } catch {
    detail = await response.text().catch(() => "");
  }

  const suffix = detail ? ` ${detail.slice(0, 180)}` : "";
  throw new Error(`${provider} request failed with HTTP ${response.status}.${suffix}`);
}

function getPublicError(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return "Unknown provider error.";
}
