import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// In-memory sliding window (per server instance). Use Redis/Upstash for multi-instance production.
const hits = new Map<string, number[]>();
/** Limit to an memwa: max demann nan yon fenèt tan pou yon kle. */
export function rateLimit(key: string, max: number, windowMs: number, now = Date.now()) {
  const recentHits = (hits.get(key) ?? []).filter(hitTime => now - hitTime < windowMs);
  if (recentHits.length >= max) { hits.set(key, recentHits); return false; }
  recentHits.push(now); hits.set(key, recentHits); return true;
};

const redis = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN ? Redis.fromEnv() : null
const limiters = new Map<string, Ratelimit>()

function limiter(max: number, windowMs: number) {
  const id = `${max}:${windowMs}`;

  let rl = limiters.get(id);

  if (!rl) {
    rl = new Ratelimit({
      redis: redis!, prefix: "rl",
      limiter: Ratelimit.slidingWindow(max, `${windowMs} ms`),
      ephemeralCache: new Map(), timeout: 1500,
    });
    limiters.set(id, rl);
  }
  return rl;
}

/** Distributed limiter (fixed window) via Upstash Redis REST when UPSTASH_REDIS_REST_URL/TOKEN are set; falls back to the in-memory limiter. */
export async function rateLimitAsync(key: string, max: number, windowMs: number) {
  if (!redis) return rateLimit(key, max, windowMs);
  // dev: limit an memwa
  try {
    const { success } = await limiter(max, windowMs).limit(key);
    return success;
  } catch (error) {
    console.error("[ratelimit] Redis indisponib, m ap itilize memwa", error);
    return rateLimit(key, max, windowMs);
  }
}