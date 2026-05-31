const Product = require('../models/Product');
const Order = require('../models/Order');
const InventoryLog = require('../models/InventoryLog');

class InventoryService {
  async checkStock(productId, variantId, quantity) {
    const product = await Product.findById(productId);

    if (!product) {
      throw new Error('Product not found');
    }

    if (variantId) {
      const variant = product.variants.id(variantId);
      if (!variant) {
        throw new Error('Variant not found');
      }
      return variant.stock >= quantity;
    }

    return product.totalStock >= quantity;
  }

  async reserveStock(productId, variantId, quantity, orderId) {
    const product = await Product.findById(productId);

    if (!product) {
      throw new Error('Product not found');
    }

    const previousStock = variantId
      ? product.variants.id(variantId).stock
      : product.totalStock;

    if (variantId) {
      const variant = product.variants.id(variantId);
      if (variant.stock < quantity) {
        throw new Error('Insufficient stock');
      }
      variant.stock -= quantity;
    } else {
      if (product.totalStock < quantity) {
        throw new Error('Insufficient stock');
      }
      product.totalStock -= quantity;
    }

    await product.save();

    await this.logInventoryChange(
      productId,
      variantId,
      'sale',
      -quantity,
      previousStock,
      previousStock - quantity,
      'Stock reserved for order',
      orderId
    );

    return true;
  }

  async releaseStock(productId, variantId, quantity, reason = 'Order cancelled') {
    const product = await Product.findById(productId);

    if (!product) {
      throw new Error('Product not found');
    }

    const previousStock = variantId
      ? product.variants.id(variantId).stock
      : product.totalStock;

    if (variantId) {
      const variant = product.variants.id(variantId);
      variant.stock += quantity;
    } else {
      product.totalStock += quantity;
    }

    await product.save();

    await this.logInventoryChange(
      productId,
      variantId,
      'return',
      quantity,
      previousStock,
      previousStock + quantity,
      reason
    );

    return true;
  }

  async adjustStock(productId, variantId, adjustment, reason, performedBy) {
    const product = await Product.findById(productId);

    if (!product) {
      throw new Error('Product not found');
    }

    const previousStock = variantId
      ? product.variants.id(variantId).stock
      : product.totalStock;

    if (variantId) {
      const variant = product.variants.id(variantId);
      variant.stock += adjustment;
      if (variant.stock < 0) variant.stock = 0;
    } else {
      product.totalStock += adjustment;
      if (product.totalStock < 0) product.totalStock = 0;
    }

    await product.save();

    await this.logInventoryChange(
      productId,
      variantId,
      'adjustment',
      adjustment,
      previousStock,
      previousStock + adjustment,
      reason,
      null,
      performedBy
    );

    return product;
  }

  async getLowStockProducts(threshold = null) {
    const query = { status: 'active' };

    if (threshold) {
      query.totalStock = { $lte: threshold };
    } else {
      query.$expr = { $lte: ['$totalStock', '$lowStockThreshold'] };
    }

    return Product.find(query)
      .select('name sku totalStock lowStockThreshold')
      .sort('totalStock')
      .exec();
  }

  async getStockHistory(productId, limit = 50) {
    return InventoryLog.find({ product: productId })
      .populate('performedBy', 'firstName lastName')
      .sort('-createdAt')
      .limit(limit)
      .exec();
  }

  async logInventoryChange(
    productId,
    variantId,
    type,
    quantity,
    previousStock,
    newStock,
    reason,
    orderId = null,
    performedBy = null
  ) {
    const log = new InventoryLog({
      product: productId,
      variant: variantId,
      type,
      quantity,
      previousStock,
      newStock,
      reason,
      order: orderId,
      performedBy
    });

    await log.save();
    return log;
  }

  async bulkUpdateStock(updates, performedBy) {
    const results = [];

    for (const update of updates) {
      try {
        const result = await this.adjustStock(
          update.productId,
          update.variantId,
          update.adjustment,
          update.reason || 'Bulk update',
          performedBy
        );
        results.push({ success: true, productId: update.productId, result });
      } catch (error) {
        results.push({ success: false, productId: update.productId, error: error.message });
      }
    }

    return results;
  }

  async checkLowStockAlerts() {
    const lowStockProducts = await this.getLowStockProducts();

    const alerts = lowStockProducts.map(product => ({
      productId: product._id,
      productName: product.name,
      currentStock: product.totalStock,
      threshold: product.lowStockThreshold,
      message: `Low stock alert: ${product.name} has only ${product.totalStock} units remaining`
    }));

    return alerts;
  }

  async getInventorySummary() {
    const totalProducts = await Product.countDocuments({ status: 'active' });

    const stockValue = await Product.aggregate([
      { $match: { status: 'active' } },
      {
        $group: {
          _id: null,
          totalValue: { $sum: { $multiply: ['$totalStock', '$costPrice'] } },
          totalUnits: { $sum: '$totalStock' }
        }
      }
    ]);

    const lowStockCount = await Product.countDocuments({
      status: 'active',
      $expr: { $lte: ['$totalStock', '$lowStockThreshold'] }
    });

    const outOfStockCount = await Product.countDocuments({
      status: 'active',
      totalStock: 0
    });

    return {
      totalProducts,
      totalValue: stockValue[0]?.totalValue || 0,
      totalUnits: stockValue[0]?.totalUnits || 0,
      lowStockCount,
      outOfStockCount
    };
  }
}

module.exports = new InventoryService();
