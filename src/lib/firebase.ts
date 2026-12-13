import "server-only";
import { randomUUID } from "crypto";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getStorage } from "firebase-admin/storage";

// Generated images are only ever downloaded from OpenAI's image host.
const ALLOWED_IMAGE_HOSTS = new Set(["oaidalleapiprodscus.blob.core.windows.net"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_CONTENT_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

// Initialised lazily so that a missing env var fails the request, not the build.
function getFirebaseApp(): App {
  const existing = getApps()[0];
  if (existing) return existing;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const storageBucket = process.env.FIREBASE_STORAGE_BUCKET;
  if (!projectId || !clientEmail || !privateKey || !storageBucket) {
    throw new Error("Firebase Admin credentials are not configured");
  }

  return initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
    storageBucket,
  });
}

export function isAllowedImageSource(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && ALLOWED_IMAGE_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

export function isFirebaseStorageUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname === "firebasestorage.googleapis.com"
    );
  } catch {
    return false;
  }
}

/**
 * Copies a generated image from OpenAI into Firebase Storage and returns a
 * token-based download URL. The object path is built from ids only, never
 * from user-supplied text.
 */
export async function uploadFileToFirebase(
  imageUrl: string,
  userId: string,
  noteId: number
): Promise<string> {
  if (!isAllowedImageSource(imageUrl)) {
    throw new Error("Image URL is not from an allowed host");
  }

  const response = await fetch(imageUrl, { redirect: "error" });
  if (!response.ok) {
    throw new Error(`Image download failed with status ${response.status}`);
  }

  const contentType = (response.headers.get("content-type") ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  if (!ALLOWED_CONTENT_TYPES.has(contentType)) {
    throw new Error(`Unexpected image content type: ${contentType}`);
  }

  const declaredLength = Number(response.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_IMAGE_BYTES) {
    throw new Error("Image is too large");
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.byteLength > MAX_IMAGE_BYTES) {
    throw new Error("Image is too large");
  }

  const extension = contentType.split("/")[1] === "jpeg" ? "jpg" : contentType.split("/")[1];
  const safeUserId = userId.replace(/[^A-Za-z0-9_-]/g, "");
  const fileName = `notes/${safeUserId}/${noteId}-${randomUUID()}.${extension}`;
  const token = randomUUID();

  const bucket = getStorage(getFirebaseApp()).bucket();
  const file = bucket.file(fileName);
  await file.save(buffer, {
    resumable: false,
    contentType,
    metadata: {
      metadata: { firebaseStorageDownloadTokens: token },
    },
  });

  return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(
    fileName
  )}?alt=media&token=${token}`;
}
