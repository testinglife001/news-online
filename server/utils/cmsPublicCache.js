const ttlMs = () => Number(process.env.CMS_PUBLIC_CACHE_TTL_MS || 60000);
const cache = new Map();

const getCacheKey = (type, scope = "default") => `${type}:${scope}`;

const getPublicCache = (type, scope) => {
  const entry = cache.get(getCacheKey(type, scope));
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(getCacheKey(type, scope));
    return null;
  }
  return entry.value;
};

const setPublicCache = (type, scope, value) => {
  cache.set(getCacheKey(type, scope), {
    value,
    expiresAt: Date.now() + ttlMs(),
  });
};

const clearPublicCache = (type) => {
  for (const key of cache.keys()) {
    if (!type || key.startsWith(`${type}:`)) {
      cache.delete(key);
    }
  }
};

module.exports = {
  getPublicCache,
  setPublicCache,
  clearPublicCache,
};
