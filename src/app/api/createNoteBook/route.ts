// /api/createNoteBook

import { db } from "@/lib/db";
import { $notes } from "@/lib/db/schema";
import { parseNoteName, readJson, MAX_NOTE_NAME_LENGTH } from "@/lib/notes";
import { generateImage, generateImagePrompt } from "@/lib/openai";
import { consumeAiQuota } from "@/lib/rateLimit";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export const runtime = "edge";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return new NextResponse("unauthorized", { status: 401 });
  }

  const body = await readJson(req);
  const name = parseNoteName(body.name);
  if (!name) {
    return new NextResponse(
      `Notebook name must be 1 to ${MAX_NOTE_NAME_LENGTH} characters`,
      { status: 400 }
    );
  }

  if (!(await consumeAiQuota(userId, "notebook"))) {
    return new NextResponse("Daily notebook limit reached, try again tomorrow", {
      status: 429,
    });
  }

  const image_description = await generateImagePrompt(name);
  if (!image_description) {
    return new NextResponse("Failed to generate image description", {
      status: 500,
    });
  }
  const image_url = await generateImage(image_description);
  if (!image_url) {
    return new NextResponse("Failed to generate image", { status: 500 });
  }
  const note_ids = await db
    .insert($notes)
    .values({
      name,
      userId,
      imageUrl: image_url,
    })
    .returning({
      insertedId: $notes.id,
    });
  return NextResponse.json({
    note_id: note_ids[0].insertedId,
  });
}
