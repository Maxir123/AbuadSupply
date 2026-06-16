/**
 * Cache Service - In-memory caching with TTL support
 * In production, swap with Redis using ioredis
 */

const NodeCache = require("node-cache");

class CacheService {
  constructor(ttlSeconds = 600) {
    this.cache = new NodeCache({
      stdTTL: ttlSeconds,
      checkperiod: ttlSeconds * 0.2,
      useClones: false,
    });
  }

  get(key) {
    const value = this.cache.get(key);
    if (value) {
      return value;
    }
    return null;
  }

  set(key, value, ttlSeconds) {
    if (ttlSeconds) {
      this.cache.set(key, value, ttlSeconds);
    } else {
      this.cache.set(key, value);
    }
  }

  del(key) {
    this.cache.del(key);
  }

  delByPattern(pattern) {
    const keys = this.cache.keys();
    const regex = new RegExp(pattern);
    keys.forEach((key) => {
      if (regex.test(key)) {
        this.cache.del(key);
      }
    });
  }

  flush() {
    this.cache.flushAll();
  }

  getStats() {
    return {
      keys: this.cache.keys().length,
      hits: this.cache.getStats().hits,
      misses: this.cache.getStats().misses,
    };
  }
}

// Singleton instance
const cache = new CacheService();

module.exports = cache;

// Standalone TTL cache for expensive queries
const productCache = new CacheService(300); // 5 minutes
const categoryCache = new CacheService(1800); // 30 minutes
const vendorCache = new CacheService(600); // 10 minutes
const settingsCache = new CacheService(3600); // 1 hour

module.exports = { cache, productCache, categoryCache, vendorCache, settingsCache };
