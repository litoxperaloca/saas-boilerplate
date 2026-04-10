interface Bucket {
  count: number;
  resetAt: number;
}

interface RateLimitOptions {
  max: number;
  windowMs: number;
}

interface RateLimitResult {
  ok: boolean;
  remaining: number;
  resetAt: number;
}

const getStore = () => {
  const globalState = globalThis as unknown as {
    __rateLimitStore?: Map<string, Bucket>;
  };
  if (!globalState.__rateLimitStore) {
    globalState.__rateLimitStore = new Map<string, Bucket>();
  }
  return globalState.__rateLimitStore;
};

export const getClientIdentifier = (request: Request) => {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) return forwardedFor.split(',')[0].trim();
  return request.headers.get('x-real-ip') || 'unknown';
};

export const checkRateLimit = (
  key: string,
  options: RateLimitOptions,
): RateLimitResult => {
  const store = getStore();
  const now = Date.now();
  const bucket = store.get(key);

  if (!bucket || now >= bucket.resetAt) {
    const resetAt = now + options.windowMs;
    store.set(key, { count: 1, resetAt });
    return {
      ok: true,
      remaining: Math.max(0, options.max - 1),
      resetAt,
    };
  }

  bucket.count += 1;
  store.set(key, bucket);

  return {
    ok: bucket.count <= options.max,
    remaining: Math.max(0, options.max - bucket.count),
    resetAt: bucket.resetAt,
  };
};
