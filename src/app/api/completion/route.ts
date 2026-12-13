// /api/completion
import { readJson } from "@/lib/notes";
import { consumeAiQuota } from "@/lib/rateLimit";
import { createOpenAI } from "@ai-sdk/openai";
import { auth } from "@clerk/nextjs/server";
import { streamText } from "ai";
import { NextResponse } from "next/server";

const MAX_PROMPT_LENGTH = 1000;

const openai = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return new NextResponse("unauthorized", { status: 401 });
  }

  const body = await readJson(req);
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) {
    return new NextResponse("Missing prompt", { status: 400 });
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    return new NextResponse("Prompt is too long", { status: 413 });
  }

  if (!(await consumeAiQuota(userId, "completion"))) {
    return new NextResponse("Too many AI requests, try again later", {
      status: 429,
    });
  }

  const result = streamText({
    model: openai("gpt-4o-mini"),
    maxOutputTokens: 100,
    messages: [
      {
        role: "system",
        content: `You are an AI writing assistant. When given a heading or title, start a new paragraph that relates to that topic. Write exactly ONE short, natural sentence that introduces or expands on the topic. Do not repeat the heading.`,
      },
      {
        role: "user",
        content: `Continue this text naturally: ${prompt}`,
      },
    ],
  });

  return result.toUIMessageStreamResponse();
}
