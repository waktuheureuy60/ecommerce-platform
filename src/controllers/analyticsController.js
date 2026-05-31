const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');

exports.getDashboard = async (req, res) => {
  try {
    const totalOrders = await Order.countDocuments();
    const totalRevenue = await Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ]);

    const totalCustomers = await User.countDocuments({ role: 'customer' });
    const totalProducts = await Product.countDocuments({ status: 'active' });

    res.json({
      totalOrders,
      totalRevenue: totalRevenue[0]?.total || 0,
      totalCustomers,
      totalProducts
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getSalesAnalytics = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const match = {};
    if (startDate || endDate) {
      match.createdAt = {};
      if (startDate) match.createdAt.$gte = new Date(startDate);
      if (endDate) match.createdAt.$lte = new Date(endDate);
    }

    const sales = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          totalSales: { $sum: '$total' },
          orderCount: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({ sales });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getProductAnalytics = async (req, res) => {
  try {
    const topProducts = await Product.find({ status: 'active' })
      .sort('-salesCount')
      .limit(10)
      .select('name salesCount viewCount ratings');

    res.json({ topProducts });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getCustomerAnalytics = async (req, res) => {
  try {
    const newCustomers = await User.countDocuments({
      role: 'customer',
      createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
    });

    res.json({ newCustomers });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getRevenueAnalytics = async (req, res) => {
  try {
    const revenue = await Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      {
        $group: {
          _id: { $month: '$createdAt' },
          total: { $sum: '$total' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({ revenue });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
