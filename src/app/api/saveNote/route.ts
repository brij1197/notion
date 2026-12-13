import { db } from "@/lib/db";
import { $notes } from "@/lib/db/schema";
import { getOwnedNote, parseNoteId, readJson } from "@/lib/notes";
import { MAX_EDITOR_STATE_BYTES, sanitizeEditorHtml } from "@/lib/sanitize";
import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return new NextResponse("unauthorized", { status: 401 });
  }

  try {
    const body = await readJson(req);
    const noteId = parseNoteId(body.noteId);
    const rawState = body.editorState;
    if (noteId === null || typeof rawState !== "string" || rawState === "") {
      return new NextResponse("Missing or invalid editorState or noteId", {
        status: 400,
      });
    }
    if (Buffer.byteLength(rawState, "utf8") > MAX_EDITOR_STATE_BYTES) {
      return new NextResponse("Note is too large", { status: 413 });
    }

    const note = await getOwnedNote(noteId, userId);
    if (!note) {
      // Same response whether the note is missing or owned by someone else.
      return new NextResponse("not found", { status: 404 });
    }

    const editorState = sanitizeEditorHtml(rawState);
    if (note.editorState !== editorState) {
      await db
        .update($notes)
        .set({ editorState })
        .where(and(eq($notes.id, noteId), eq($notes.userId, userId)));
    }
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
