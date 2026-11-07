import { db } from '../db/index.ts';
import { rateLimits } from '../db/schema.ts';
import { eq } from 'drizzle-orm';

/**
 * Checks if a key (e.g. `ip:1.2.3.4:submit` or `track:fail:1.2.3.4`) is rate-limited.
 * @param key unique identifier for the rate limit check
 * @param maxAttempts maximum allowed attempts before lock
 * @param windowMs time window in milliseconds
 * @param lockoutDurationMs how long to lock out once limit is breached
 */
export async function checkRateLimit(
  key: string,
  maxAttempts: number = 10,
  windowMs: number = 60 * 1000,
  lockoutDurationMs: number = 5 * 60 * 1000
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds?: number }> {
  const now = new Date();

  const records = await db
    .select()
    .from(rateLimits)
    .where(eq(rateLimits.key, key))
    .limit(1);

  if (records.length === 0) {
    await db.insert(rateLimits).values({
      key,
      attempts: 1,
      firstAttemptAt: now,
    });
    return { allowed: true, remaining: maxAttempts - 1 };
  }

  const record = records[0];

  // If locked out, check if lock has expired
  if (record.lockedUntil) {
    if (now < new Date(record.lockedUntil)) {
      const retryAfterSeconds = Math.ceil(
        (new Date(record.lockedUntil).getTime() - now.getTime()) / 1000
      );
      return { allowed: false, remaining: 0, retryAfterSeconds };
    } else {
      // Lock has expired, reset counter
      await db
        .update(rateLimits)
        .set({
          attempts: 1,
          firstAttemptAt: now,
          lockedUntil: null,
        })
        .where(eq(rateLimits.key, key));
      return { allowed: true, remaining: maxAttempts - 1 };
    }
  }

  // Check if window has expired
  const windowPassed = now.getTime() - new Date(record.firstAttemptAt).getTime() > windowMs;
  if (windowPassed) {
    await db
      .update(rateLimits)
      .set({
        attempts: 1,
        firstAttemptAt: now,
        lockedUntil: null,
      })
      .where(eq(rateLimits.key, key));
    return { allowed: true, remaining: maxAttempts - 1 };
  }

  // Increment attempts within active window
  const newAttempts = record.attempts + 1;
  if (newAttempts > maxAttempts) {
    const lockedUntil = new Date(now.getTime() + lockoutDurationMs);
    await db
      .update(rateLimits)
      .set({
        attempts: newAttempts,
        lockedUntil,
      })
      .where(eq(rateLimits.key, key));

    const retryAfterSeconds = Math.ceil(lockoutDurationMs / 1000);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  await db
    .update(rateLimits)
    .set({
      attempts: newAttempts,
    })
    .where(eq(rateLimits.key, key));

  return { allowed: true, remaining: maxAttempts - newAttempts };
}

// Reset rate limit key on successful action (e.g. successful login or tracking lookup)
export async function resetRateLimit(key: string): Promise<void> {
  await db.delete(rateLimits).where(eq(rateLimits.key, key));
}
