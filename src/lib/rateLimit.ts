import { and, count, eq, gt, lt } from "drizzle-orm";
import { db } from "@/lib/db";
import { $aiUsage } from "@/lib/db/schema";

type Limit = { max: number; windowMs: number };

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// Per-user limits on calls that spend OpenAI credits.
// Override with AI_COMPLETION_LIMIT_PER_HOUR / AI_NOTEBOOK_LIMIT_PER_DAY.
export const LIMITS = {
  completion: {
    max: Number(process.env.AI_COMPLETION_LIMIT_PER_HOUR) || 30,
    windowMs: HOUR,
  },
  notebook: {
    max: Number(process.env.AI_NOTEBOOK_LIMIT_PER_DAY) || 10,
    windowMs: DAY,
  },
} satisfies Record<string, Limit>;

export type LimitKind = keyof typeof LIMITS;

/**
 * Records one use of `kind` for `userId` if the user is under the limit.
 * Returns false (and records nothing) when the limit has been reached.
 */
export async function consumeAiQuota(userId: string, kind: LimitKind): Promise<boolean> {
  const { max, windowMs } = LIMITS[kind];
  const since = new Date(Date.now() - windowMs);

  const [{ used }] = await db
    .select({ used: count() })
    .from($aiUsage)
    .where(
      and(
        eq($aiUsage.userId, userId),
        eq($aiUsage.kind, kind),
        gt($aiUsage.createdAt, since)
      )
    );

  if (used >= max) return false;

  await db.insert($aiUsage).values({ userId, kind });

  // Opportunistic cleanup of rows older than the longest window.
  if (Math.random() < 0.01) {
    await db.delete($aiUsage).where(lt($aiUsage.createdAt, new Date(Date.now() - 2 * DAY)));
  }
  return true;
}
