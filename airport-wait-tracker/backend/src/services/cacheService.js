// cacheService.js — in-memory TTL cache using node-cache
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 120, checkperiod: 60 });

async function getCachedOrFetch(key, ttl, fetchFn) {
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  const data = await fetchFn();
  cache.set(key, data, ttl);
  return data;
}

function invalidate(key) {
  cache.del(key);
}

function getStats() {
  return cache.getStats();
}

module.exports = { getCachedOrFetch, invalidate, getStats };
