import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { $notes } from "@/lib/db/schema";

export const MAX_NOTE_NAME_LENGTH = 100;

// Accepts a number or numeric string and returns a positive integer id, or null.
export function parseNoteId(value: unknown): number | null {
  const id =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\d+$/.test(value)
        ? Number(value)
        : NaN;
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

// Validates a notebook name from user input. Returns the trimmed name, or null if invalid.
export function parseNoteName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.trim();
  if (name.length === 0 || name.length > MAX_NOTE_NAME_LENGTH) return null;
  return name;
}

// Returns the note only if it exists and belongs to the given user.
export async function getOwnedNote(noteId: number, userId: string) {
  const notes = await db
    .select()
    .from($notes)
    .where(and(eq($notes.id, noteId), eq($notes.userId, userId)));
  return notes[0] ?? null;
}

// Safe JSON body parsing: returns {} for missing or malformed bodies.
export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
