const Product = require('../models/Product');

exports.getInventory = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const products = await Product.find({ status: 'active' })
      .select('name sku totalStock lowStockThreshold variants')
      .sort('name')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const count = await Product.countDocuments({ status: 'active' });

    res.json({
      products,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getLowStock = async (req, res) => {
  try {
    const products = await Product.find({
      status: 'active',
      $expr: { $lte: ['$totalStock', '$lowStockThreshold'] }
    })
      .select('name sku totalStock lowStockThreshold')
      .sort('totalStock')
      .exec();

    res.json({ products });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateStock = async (req, res) => {
  try {
    const { productId } = req.params;
    const { stock } = req.body;

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    product.totalStock = stock;
    await product.save();

    res.json({ message: 'Stock updated successfully', product });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.adjustStock = async (req, res) => {
  try {
    const { productId } = req.params;
    const { adjustment, reason } = req.body;

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    product.totalStock += adjustment;
    await product.save();

    res.json({ message: 'Stock adjusted successfully', product });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getStockHistory = async (req, res) => {
  try {
    res.json({ history: [] });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
