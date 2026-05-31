const Product = require('../models/Product');
const { redisClient } = require('../index');

class SearchService {
  async searchProducts(query, filters = {}) {
    const {
      category,
      minPrice,
      maxPrice,
      brand,
      tags,
      inStock,
      rating,
      sort = '-createdAt',
      page = 1,
      limit = 20
    } = filters;

    const searchFilter = {
      status: 'active',
      $text: { $search: query }
    };

    if (category) searchFilter.category = category;
    if (brand) searchFilter.brand = brand;
    if (tags) searchFilter.tags = { $in: Array.isArray(tags) ? tags : [tags] };
    if (inStock) searchFilter.totalStock = { $gt: 0 };
    if (rating) searchFilter['ratings.average'] = { $gte: parseFloat(rating) };

    if (minPrice || maxPrice) {
      searchFilter.basePrice = {};
      if (minPrice) searchFilter.basePrice.$gte = parseFloat(minPrice);
      if (maxPrice) searchFilter.basePrice.$lte = parseFloat(maxPrice);
    }

    const products = await Product.find(searchFilter)
      .populate('category', 'name slug')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const count = await Product.countDocuments(searchFilter);

    return {
      products,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count
    };
  }

  async autocomplete(query, limit = 10) {
    const cacheKey = `autocomplete:${query}`;

    try {
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.error('Redis error:', error);
    }

    const products = await Product.find({
      status: 'active',
      name: { $regex: query, $options: 'i' }
    })
      .select('name slug images basePrice')
      .limit(limit)
      .exec();

    const suggestions = products.map(p => ({
      id: p._id,
      name: p.name,
      slug: p.slug,
      image: p.images[0],
      price: p.basePrice
    }));

    try {
      await redisClient.setEx(cacheKey, 3600, JSON.stringify(suggestions));
    } catch (error) {
      console.error('Redis error:', error);
    }

    return suggestions;
  }

  async getFacets(query) {
    const baseFilter = {
      status: 'active',
      $text: { $search: query }
    };

    const categories = await Product.aggregate([
      { $match: baseFilter },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'category' } },
      { $unwind: '$category' },
      { $project: { name: '$category.name', slug: '$category.slug', count: 1 } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    const brands = await Product.aggregate([
      { $match: baseFilter },
      { $group: { _id: '$brand', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    const priceRanges = await Product.aggregate([
      { $match: baseFilter },
      {
        $bucket: {
          groupBy: '$basePrice',
          boundaries: [0, 25, 50, 100, 200, 500, 1000, 10000],
          default: 'Other',
          output: { count: { $sum: 1 } }
        }
      }
    ]);

    return {
      categories,
      brands: brands.map(b => ({ name: b._id, count: b.count })),
      priceRanges
    };
  }

  async getSuggestions(query) {
    const products = await Product.find({
      status: 'active',
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { tags: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } }
      ]
    })
      .select('name tags')
      .limit(20)
      .exec();

    const suggestions = new Set();

    products.forEach(product => {
      suggestions.add(product.name);
      product.tags.forEach(tag => {
        if (tag.toLowerCase().includes(query.toLowerCase())) {
          suggestions.add(tag);
        }
      });
    });

    return Array.from(suggestions).slice(0, 10);
  }

  async getPopularSearches(limit = 10) {
    const cacheKey = 'popular_searches';

    try {
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.error('Redis error:', error);
    }

    const searches = [
      'laptop', 'phone', 'headphones', 'camera', 'watch',
      'shoes', 'bag', 'jacket', 'sunglasses', 'book'
    ];

    try {
      await redisClient.setEx(cacheKey, 86400, JSON.stringify(searches));
    } catch (error) {
      console.error('Redis error:', error);
    }

    return searches.slice(0, limit);
  }

  async trackSearch(query, userId = null, resultsCount = 0) {
    try {
      await redisClient.zIncrBy('search_queries', 1, query);

      if (userId) {
        await redisClient.lPush(`user_searches:${userId}`, JSON.stringify({
          query,
          timestamp: new Date(),
          resultsCount
        }));
        await redisClient.lTrim(`user_searches:${userId}`, 0, 49);
      }
    } catch (error) {
      console.error('Redis error:', error);
    }
  }

  async getUserSearchHistory(userId, limit = 20) {
    try {
      const history = await redisClient.lRange(`user_searches:${userId}`, 0, limit - 1);
      return history.map(h => JSON.parse(h));
    } catch (error) {
      console.error('Redis error:', error);
      return [];
    }
  }

  async getTrendingSearches(limit = 10) {
    try {
      const trending = await redisClient.zRevRange('search_queries', 0, limit - 1, {
        withScores: true
      });

      return trending.map((item, index) => {
        if (index % 2 === 0) {
          return { query: item, count: trending[index + 1] };
        }
      }).filter(Boolean);
    } catch (error) {
      console.error('Redis error:', error);
      return [];
    }
  }
}

module.exports = new SearchService();
