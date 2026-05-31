const { redisClient } = require('../index');

class CacheService {
  constructor() {
    this.defaultTTL = 3600;
  }

  async get(key) {
    try {
      const data = await redisClient.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  async set(key, value, ttl = this.defaultTTL) {
    try {
      await redisClient.setEx(key, ttl, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error('Cache set error:', error);
      return false;
    }
  }

  async del(key) {
    try {
      await redisClient.del(key);
      return true;
    } catch (error) {
      console.error('Cache delete error:', error);
      return false;
    }
  }

  async delPattern(pattern) {
    try {
      const keys = await redisClient.keys(pattern);
      if (keys.length > 0) {
        await redisClient.del(keys);
      }
      return true;
    } catch (error) {
      console.error('Cache delete pattern error:', error);
      return false;
    }
  }

  async exists(key) {
    try {
      return await redisClient.exists(key);
    } catch (error) {
      console.error('Cache exists error:', error);
      return false;
    }
  }

  async increment(key, amount = 1) {
    try {
      return await redisClient.incrBy(key, amount);
    } catch (error) {
      console.error('Cache increment error:', error);
      return null;
    }
  }

  async decrement(key, amount = 1) {
    try {
      return await redisClient.decrBy(key, amount);
    } catch (error) {
      console.error('Cache decrement error:', error);
      return null;
    }
  }

  async expire(key, ttl) {
    try {
      await redisClient.expire(key, ttl);
      return true;
    } catch (error) {
      console.error('Cache expire error:', error);
      return false;
    }
  }

  async ttl(key) {
    try {
      return await redisClient.ttl(key);
    } catch (error) {
      console.error('Cache ttl error:', error);
      return -1;
    }
  }

  async flush() {
    try {
      await redisClient.flushDb();
      return true;
    } catch (error) {
      console.error('Cache flush error:', error);
      return false;
    }
  }

  async getOrSet(key, fetchFunction, ttl = this.defaultTTL) {
    const cached = await this.get(key);

    if (cached !== null) {
      return cached;
    }

    const data = await fetchFunction();
    await this.set(key, data, ttl);

    return data;
  }

  async remember(key, ttl, callback) {
    return this.getOrSet(key, callback, ttl);
  }

  async tags(tags, key, value, ttl = this.defaultTTL) {
    await this.set(key, value, ttl);

    for (const tag of tags) {
      await redisClient.sAdd(`tag:${tag}`, key);
    }

    return true;
  }

  async flushTags(tags) {
    for (const tag of tags) {
      const keys = await redisClient.sMembers(`tag:${tag}`);

      if (keys.length > 0) {
        await redisClient.del(keys);
      }

      await redisClient.del(`tag:${tag}`);
    }

    return true;
  }

  generateKey(...parts) {
    return parts.join(':');
  }

  async mget(keys) {
    try {
      const values = await redisClient.mGet(keys);
      return values.map(v => v ? JSON.parse(v) : null);
    } catch (error) {
      console.error('Cache mget error:', error);
      return [];
    }
  }

  async mset(keyValuePairs, ttl = this.defaultTTL) {
    try {
      const pipeline = redisClient.multi();

      for (const [key, value] of Object.entries(keyValuePairs)) {
        pipeline.setEx(key, ttl, JSON.stringify(value));
      }

      await pipeline.exec();
      return true;
    } catch (error) {
      console.error('Cache mset error:', error);
      return false;
    }
  }

  async lock(key, ttl = 10) {
    try {
      const lockKey = `lock:${key}`;
      const result = await redisClient.set(lockKey, '1', {
        NX: true,
        EX: ttl
      });
      return result === 'OK';
    } catch (error) {
      console.error('Cache lock error:', error);
      return false;
    }
  }

  async unlock(key) {
    try {
      const lockKey = `lock:${key}`;
      await redisClient.del(lockKey);
      return true;
    } catch (error) {
      console.error('Cache unlock error:', error);
      return false;
    }
  }

  async withLock(key, callback, ttl = 10) {
    const locked = await this.lock(key, ttl);

    if (!locked) {
      throw new Error('Could not acquire lock');
    }

    try {
      return await callback();
    } finally {
      await this.unlock(key);
    }
  }
}

module.exports = new CacheService();
