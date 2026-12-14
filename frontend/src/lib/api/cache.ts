interface CacheEntry<T> {
  readonly value: T;
  readonly expiresAt: number;
}

const DEFAULT_CACHE_TTL_MS = 3 * 60 * 1000; // 3 menit

const valueCache = new Map<string, CacheEntry<unknown>>();
const inflightRequests = new Map<string, Promise<unknown>>();

/**
 * Client-side TTL cache + in-flight request deduplication.
 * Mencegah request duplikat saat beberapa komponen memuat endpoint yang sama
 * dan membuat navigasi bolak-balik antar halaman terasa instan (0 ms).
 */
export async function cachedFetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs = DEFAULT_CACHE_TTL_MS,
): Promise<T> {
  const now = Date.now();
  const cached = valueCache.get(key);
  if (cached && now < cached.expiresAt) {
    return cached.value as T;
  }

  const inflight = inflightRequests.get(key);
  if (inflight) {
    return inflight as Promise<T>;
  }

  const promise = fetcher()
    .then((result) => {
      valueCache.set(key, {
        value: result,
        expiresAt: Date.now() + ttlMs,
      });
      return result;
    })
    .finally(() => {
      inflightRequests.delete(key);
    });

  inflightRequests.set(key, promise);
  return promise;
}

export function getCachedValue<T>(key: string): T | null {
  const cached = valueCache.get(key);
  if (!cached) return null;
  if (Date.now() >= cached.expiresAt) {
    valueCache.delete(key);
    return null;
  }
  return cached.value as T;
}

export function invalidateCacheByPrefix(prefix: string): void {
  for (const key of valueCache.keys()) {
    if (key.startsWith(prefix)) {
      valueCache.delete(key);
    }
  }
}

export function clearApiCache(): void {
  valueCache.clear();
  inflightRequests.clear();
}
