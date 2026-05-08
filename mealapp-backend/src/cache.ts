import Redis from 'ioredis';

export const cache = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');

export const cacheGetJSON = async <T>(key: string): Promise<T | null> => {
  const raw = await cache.get(key);
  return raw ? (JSON.parse(raw) as T) : null;
};

export const cacheSetJSON = async (
  key: string,
  value: unknown,
  ttlSeconds = 3600,
): Promise<void> => {
  await cache.set(key, JSON.stringify(value), 'EX', ttlSeconds);
};
