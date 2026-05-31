const Product = require('../models/Product');
const Review = require('../models/Review');

class ProductService {
  async createProduct(productData, userId, userRole) {
    if (userRole === 'vendor') {
      productData.vendor = userId;
    }

    const product = new Product(productData);
    await product.save();

    return product;
  }

  async updateProduct(productId, updateData, userId, userRole) {
    const product = await Product.findById(productId);

    if (!product) {
      throw new Error('Product not found');
    }

    if (userRole === 'vendor' && product.vendor.toString() !== userId.toString()) {
      throw new Error('Not authorized');
    }

    Object.assign(product, updateData);
    await product.save();

    return product;
  }

  async deleteProduct(productId, userId, userRole) {
    const product = await Product.findById(productId);

    if (!product) {
      throw new Error('Product not found');
    }

    if (userRole === 'vendor' && product.vendor.toString() !== userId.toString()) {
      throw new Error('Not authorized');
    }

    product.status = 'archived';
    await product.save();

    return product;
  }

  async getProductWithReviews(productId) {
    const product = await Product.findById(productId)
      .populate('category', 'name slug')
      .populate('vendor', 'firstName lastName businessName');

    if (!product) {
      throw new Error('Product not found');
    }

    const reviews = await Review.find({ product: productId, status: 'approved' })
      .populate('user', 'firstName lastName')
      .sort('-createdAt')
      .limit(10)
      .exec();

    return {
      product,
      reviews
    };
  }

  async updateProductRating(productId) {
    const reviews = await Review.find({ product: productId, status: 'approved' });

    if (reviews.length === 0) {
      return;
    }

    const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

    await Product.findByIdAndUpdate(productId, {
      'ratings.average': avgRating,
      'ratings.count': reviews.length
    });
  }

  async addVariant(productId, variantData) {
    const product = await Product.findById(productId);

    if (!product) {
      throw new Error('Product not found');
    }

    product.variants.push(variantData);
    await product.save();

    return product;
  }

  async updateVariant(productId, variantId, variantData) {
    const product = await Product.findById(productId);

    if (!product) {
      throw new Error('Product not found');
    }

    const variant = product.variants.id(variantId);

    if (!variant) {
      throw new Error('Variant not found');
    }

    Object.assign(variant, variantData);
    await product.save();

    return product;
  }

  async deleteVariant(productId, variantId) {
    const product = await Product.findById(productId);

    if (!product) {
      throw new Error('Product not found');
    }

    product.variants.id(variantId).remove();
    await product.save();

    return product;
  }

  async bulkUpdatePrices(updates, userId, userRole) {
    const results = [];

    for (const update of updates) {
      try {
        const product = await Product.findById(update.productId);

        if (!product) {
          results.push({ success: false, productId: update.productId, error: 'Product not found' });
          continue;
        }

        if (userRole === 'vendor' && product.vendor.toString() !== userId.toString()) {
          results.push({ success: false, productId: update.productId, error: 'Not authorized' });
          continue;
        }

        product.basePrice = update.basePrice;
        if (update.compareAtPrice) {
          product.compareAtPrice = update.compareAtPrice;
        }

        await product.save();

        results.push({ success: true, productId: update.productId });
      } catch (error) {
        results.push({ success: false, productId: update.productId, error: error.message });
      }
    }

    return results;
  }

  async getProductStats(productId) {
    const product = await Product.findById(productId);

    if (!product) {
      throw new Error('Product not found');
    }

    const reviewCount = await Review.countDocuments({ product: productId, status: 'approved' });

    return {
      viewCount: product.viewCount,
      salesCount: product.salesCount,
      reviewCount,
      rating: product.ratings.average,
      stock: product.totalStock
    };
  }

  async incrementViewCount(productId) {
    await Product.findByIdAndUpdate(productId, {
      $inc: { viewCount: 1 }
    });
  }
}

module.exports = new ProductService();
