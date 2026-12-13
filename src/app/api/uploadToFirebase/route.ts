import { db } from "@/lib/db";
import { $notes } from "@/lib/db/schema";
import { isFirebaseStorageUrl, uploadFileToFirebase } from "@/lib/firebase";
import { getOwnedNote, parseNoteId, readJson } from "@/lib/notes";
import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

// firebase-admin needs the Node.js runtime.
export const runtime = "nodejs";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return new NextResponse("unauthorized", { status: 401 });
  }

  try {
    const body = await readJson(req);
    const noteId = parseNoteId(body.noteId);
    if (noteId === null) {
      return new NextResponse("invalid noteId", { status: 400 });
    }

    const note = await getOwnedNote(noteId, userId);
    if (!note) {
      return new NextResponse("not found", { status: 404 });
    }
    if (!note.imageUrl) {
      return new NextResponse("no image url", { status: 400 });
    }
    // Already copied: nothing to do, and no repeated uploads.
    if (isFirebaseStorageUrl(note.imageUrl)) {
      return new NextResponse("ok", { status: 200 });
    }

    const firebaseUrl = await uploadFileToFirebase(note.imageUrl, userId, noteId);
    await db
      .update($notes)
      .set({ imageUrl: firebaseUrl })
      .where(and(eq($notes.id, noteId), eq($notes.userId, userId)));
    return new NextResponse("ok", { status: 200 });
  } catch (error) {
    console.error(error);
    return new NextResponse("error", { status: 500 });
  }
}
