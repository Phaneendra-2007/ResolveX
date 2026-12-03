interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const globalForCache = globalThis as unknown as {
  __resolvexTtlCache?: Map<string, CacheEntry<unknown>>;
};

const store =
  globalForCache.__resolvexTtlCache ?? new Map<string, CacheEntry<unknown>>();

if (process.env.NODE_ENV !== "production") {
  globalForCache.__resolvexTtlCache = store;
}

const MAX_ENTRIES = 500;

/**
 * Lightweight short-TTL server cache to avoid repeated remote DB roundtrips on
 * rapid sequential button clicks and page navigations. Disabled during unit tests.
 */
export async function cachedLookup<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>
): Promise<T> {
  if (process.env.NODE_ENV === "test") {
    return loader();
  }

  const now = Date.now();
  const existing = store.get(key) as CacheEntry<T> | undefined;
  if (existing && existing.expiresAt > now) {
    return existing.value;
  }

  const value = await loader();
  if (store.size >= MAX_ENTRIES) {
    const firstKey = store.keys().next().value;
    if (firstKey) store.delete(firstKey);
  }
  store.set(key, { value, expiresAt: now + ttlMs });
  return value;
}

export function invalidateCachePrefix(prefix: string): void {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}
