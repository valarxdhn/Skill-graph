const buckets = new Map();
const MAX_BUCKETS = 1000;

function getClientKey(request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return request.headers.get("x-real-ip") || forwarded || "unknown";
}

export function checkRequestLimit(request, scope, options = {}) {
  const envLimit = Number(process.env.AI_RATE_LIMIT_PER_MIN);
  const defaultLimit = Number.isInteger(envLimit) && envLimit > 0 ? envLimit : 12;
  const { limit = defaultLimit, windowMs = 60000 } = options;
  const now = Date.now();
  const key = `${scope}:${getClientKey(request)}`;
  const current = buckets.get(key);
  if (!current || now - current.startedAt >= windowMs) {
    buckets.delete(key);
    buckets.set(key, { startedAt: now, count: 1 });
    while (buckets.size > MAX_BUCKETS) {
      buckets.delete(buckets.keys().next().value);
    }
    return { allowed: true, retryAfterSeconds: null };
  }

  if (current.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((windowMs - (now - current.startedAt)) / 1000)),
    };
  }
  current.count += 1;
  return { allowed: true, retryAfterSeconds: null };
}

export function clearRequestLimits() {
  buckets.clear();
}
