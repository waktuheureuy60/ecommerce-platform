const Vendor = require('../models/Vendor');
const Product = require('../models/Product');
const Order = require('../models/Order');

exports.getVendors = async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const filter = {};

    if (status) filter.status = status;

    const vendors = await Vendor.find(filter)
      .populate('user', 'firstName lastName email')
      .sort('-createdAt')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const count = await Vendor.countDocuments(filter);

    res.json({
      vendors,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getVendorById = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id)
      .populate('user', 'firstName lastName email phone');

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    res.json({ vendor });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getVendorProfile = async (req, res) => {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id })
      .populate('user', 'firstName lastName email phone');

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor profile not found' });
    }

    res.json({ vendor });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createVendor = async (req, res) => {
  try {
    const existingVendor = await Vendor.findOne({ user: req.user._id });

    if (existingVendor) {
      return res.status(400).json({ error: 'Vendor profile already exists' });
    }

    const vendorData = { ...req.body, user: req.user._id };
    const vendor = new Vendor(vendorData);
    await vendor.save();

    res.status(201).json({ message: 'Vendor application submitted', vendor });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateVendor = async (req, res) => {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor profile not found' });
    }

    Object.assign(vendor, req.body);
    vendor.updatedAt = Date.now();
    await vendor.save();

    res.json({ message: 'Vendor profile updated', vendor });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.approveVendor = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    vendor.status = 'approved';
    vendor.approvedBy = req.user._id;
    vendor.approvedAt = new Date();
    await vendor.save();

    res.json({ message: 'Vendor approved', vendor });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.rejectVendor = async (req, res) => {
  try {
    const { reason } = req.body;

    const vendor = await Vendor.findById(req.params.id);

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    vendor.status = 'rejected';
    await vendor.save();

    res.json({ message: 'Vendor rejected', vendor });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.suspendVendor = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    vendor.status = 'suspended';
    await vendor.save();

    await Product.updateMany(
      { vendor: vendor.user },
      { status: 'archived' }
    );

    res.json({ message: 'Vendor suspended', vendor });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getVendorAnalytics = async (req, res) => {
  try {
    const vendor = await Vendor.findOne({ user: req.user._id });

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor profile not found' });
    }

    const products = await Product.countDocuments({ vendor: req.user._id });

    const orders = await Order.aggregate([
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'productInfo'
        }
      },
      { $unwind: '$productInfo' },
      { $match: { 'productInfo.vendor': req.user._id } },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalRevenue: { $sum: '$items.total' }
        }
      }
    ]);

    const analytics = {
      products,
      totalOrders: orders[0]?.totalOrders || 0,
      totalRevenue: orders[0]?.totalRevenue || 0,
      commission: vendor.commission
    };

    res.json({ analytics });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
