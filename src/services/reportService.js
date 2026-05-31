const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Review = require('../models/Review');

class ReportService {
  async generateSalesReport(startDate, endDate) {
    const match = {
      paymentStatus: 'paid',
      createdAt: {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      }
    };

    const totalSales = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$total' },
          totalOrders: { $sum: 1 },
          averageOrderValue: { $avg: '$total' }
        }
      }
    ]);

    const salesByDay = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const topProducts = await Order.aggregate([
      { $match: match },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          totalSold: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.total' }
        }
      },
      { $sort: { revenue: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'product'
        }
      },
      { $unwind: '$product' },
      {
        $project: {
          name: '$product.name',
          totalSold: 1,
          revenue: 1
        }
      }
    ]);

    return {
      summary: totalSales[0] || { totalRevenue: 0, totalOrders: 0, averageOrderValue: 0 },
      salesByDay,
      topProducts
    };
  }

  async generateCustomerReport(startDate, endDate) {
    const match = {
      createdAt: {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      }
    };

    const newCustomers = await User.countDocuments({
      ...match,
      role: 'customer'
    });

    const topCustomers = await Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      {
        $group: {
          _id: '$user',
          totalSpent: { $sum: '$total' },
          orderCount: { $sum: 1 }
        }
      },
      { $sort: { totalSpent: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $project: {
          name: { $concat: ['$user.firstName', ' ', '$user.lastName'] },
          email: '$user.email',
          totalSpent: 1,
          orderCount: 1
        }
      }
    ]);

    const customersByLocation = await User.aggregate([
      { $match: { ...match, role: 'customer' } },
      { $unwind: '$addresses' },
      {
        $group: {
          _id: '$addresses.state',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    return {
      newCustomers,
      topCustomers,
      customersByLocation
    };
  }

  async generateProductReport() {
    const totalProducts = await Product.countDocuments({ status: 'active' });

    const productsByCategory = await Product.aggregate([
      { $match: { status: 'active' } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category'
        }
      },
      { $unwind: '$category' },
      {
        $project: {
          name: '$category.name',
          count: 1
        }
      },
      { $sort: { count: -1 } }
    ]);

    const lowStockProducts = await Product.find({
      status: 'active',
      $expr: { $lte: ['$totalStock', '$lowStockThreshold'] }
    })
      .select('name sku totalStock lowStockThreshold')
      .limit(20)
      .exec();

    const topRatedProducts = await Product.find({ status: 'active' })
      .sort('-ratings.average -ratings.count')
      .limit(10)
      .select('name ratings images basePrice')
      .exec();

    return {
      totalProducts,
      productsByCategory,
      lowStockProducts,
      topRatedProducts
    };
  }

  async generateInventoryReport() {
    const totalValue = await Product.aggregate([
      { $match: { status: 'active' } },
      {
        $group: {
          _id: null,
          totalValue: { $sum: { $multiply: ['$totalStock', '$costPrice'] } },
          totalUnits: { $sum: '$totalStock' }
        }
      }
    ]);

    const stockByCategory = await Product.aggregate([
      { $match: { status: 'active' } },
      {
        $group: {
          _id: '$category',
          totalStock: { $sum: '$totalStock' },
          totalValue: { $sum: { $multiply: ['$totalStock', '$costPrice'] } }
        }
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category'
        }
      },
      { $unwind: '$category' },
      {
        $project: {
          name: '$category.name',
          totalStock: 1,
          totalValue: 1
        }
      },
      { $sort: { totalValue: -1 } }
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
      summary: totalValue[0] || { totalValue: 0, totalUnits: 0 },
      stockByCategory,
      lowStockCount,
      outOfStockCount
    };
  }

  async generateReviewReport(startDate, endDate) {
    const match = {
      createdAt: {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      },
      status: 'approved'
    };

    const totalReviews = await Review.countDocuments(match);

    const averageRating = await Review.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' }
        }
      }
    ]);

    const ratingDistribution = await Review.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$rating',
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: -1 } }
    ]);

    const mostReviewedProducts = await Review.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$product',
          reviewCount: { $sum: 1 },
          avgRating: { $avg: '$rating' }
        }
      },
      { $sort: { reviewCount: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'product'
        }
      },
      { $unwind: '$product' },
      {
        $project: {
          name: '$product.name',
          reviewCount: 1,
          avgRating: 1
        }
      }
    ]);

    return {
      totalReviews,
      averageRating: averageRating[0]?.avgRating || 0,
      ratingDistribution,
      mostReviewedProducts
    };
  }

  async generateOrderReport(startDate, endDate) {
    const match = {
      createdAt: {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      }
    };

    const ordersByStatus = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const ordersByPaymentStatus = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$paymentStatus',
          count: { $sum: 1 }
        }
      }
    ]);

    const averageProcessingTime = await Order.aggregate([
      {
        $match: {
          ...match,
          status: 'delivered'
        }
      },
      {
        $project: {
          processingTime: {
            $subtract: [
              { $arrayElemAt: ['$timeline.timestamp', -1] },
              '$createdAt'
            ]
          }
        }
      },
      {
        $group: {
          _id: null,
          avgTime: { $avg: '$processingTime' }
        }
      }
    ]);

    return {
      ordersByStatus,
      ordersByPaymentStatus,
      averageProcessingTime: averageProcessingTime[0]?.avgTime || 0
    };
  }

  async generateFullReport(startDate, endDate) {
    const [sales, customers, products, inventory, reviews, orders] = await Promise.all([
      this.generateSalesReport(startDate, endDate),
      this.generateCustomerReport(startDate, endDate),
      this.generateProductReport(),
      this.generateInventoryReport(),
      this.generateReviewReport(startDate, endDate),
      this.generateOrderReport(startDate, endDate)
    ]);

    return {
      period: { startDate, endDate },
      generatedAt: new Date(),
      sales,
      customers,
      products,
      inventory,
      reviews,
      orders
    };
  }
}

module.exports = new ReportService();
