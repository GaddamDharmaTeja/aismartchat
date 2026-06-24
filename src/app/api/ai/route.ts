import { AiProviderError, generateResponse } from "@/services/aiProvider";
import type { AiRequest } from "@/types/chat";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<AiRequest>;
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const image = typeof body.image === "string" && body.image.length > 0 ? body.image : null;
    const audio = typeof body.audio === "string" && body.audio.length > 0 ? body.audio : null;

    if (!message && !image && !audio) {
      return NextResponse.json({ success: false, error: "Please enter a message, attach an image, or use voice input." }, { status: 400 });
    }

    const result = await generateResponse({ message, image, audio });
    return NextResponse.json({
      success: true,
      answer: result.answer,
      provider: result.provider,
      model: result.model,
      attempts: result.attempts
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Something went wrong while contacting the AI provider.";
    const attempts = error instanceof AiProviderError ? error.attempts : [];
    return NextResponse.json({ success: false, error: message, attempts }, { status: 503 });
  }
}
