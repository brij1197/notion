import { db } from "@/lib/db";
import { $notes } from "@/lib/db/schema";
import { parseNoteId, readJson } from "@/lib/notes";
import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return new NextResponse("unauthorized", { status: 401 });
  }

  const body = await readJson(req);
  const noteId = parseNoteId(body.noteId);
  if (noteId === null) {
    return new NextResponse("invalid noteId", { status: 400 });
  }

  // Only delete the note if it belongs to the caller.
  const deleted = await db
    .delete($notes)
    .where(and(eq($notes.id, noteId), eq($notes.userId, userId)))
    .returning({ id: $notes.id });

  if (deleted.length === 0) {
    return new NextResponse("not found", { status: 404 });
  }
  return new NextResponse("ok", { status: 200 });
}
