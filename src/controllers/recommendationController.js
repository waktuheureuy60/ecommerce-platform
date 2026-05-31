const Product = require('../models/Product');
const Order = require('../models/Order');

exports.getRecommendations = async (req, res) => {
  try {
    const { productId, userId } = req.query;

    if (productId) {
      const product = await Product.findById(productId);

      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }

      const recommendations = await Product.find({
        category: product.category,
        _id: { $ne: productId },
        status: 'active'
      })
        .limit(6)
        .select('name images basePrice ratings')
        .exec();

      return res.json({ recommendations });
    }

    if (userId) {
      const orders = await Order.find({ user: userId })
        .populate('items.product')
        .limit(5)
        .exec();

      const purchasedCategories = new Set();
      orders.forEach(order => {
        order.items.forEach(item => {
          if (item.product?.category) {
            purchasedCategories.add(item.product.category.toString());
          }
        });
      });

      const recommendations = await Product.find({
        category: { $in: Array.from(purchasedCategories) },
        status: 'active'
      })
        .limit(10)
        .select('name images basePrice ratings')
        .sort('-ratings.average')
        .exec();

      return res.json({ recommendations });
    }

    const recommendations = await Product.find({ status: 'active', featured: true })
      .limit(10)
      .select('name images basePrice ratings')
      .exec();

    res.json({ recommendations });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getRelatedProducts = async (req, res) => {
  try {
    const { productId } = req.params;

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const relatedProducts = await Product.find({
      $or: [
        { category: product.category },
        { tags: { $in: product.tags } },
        { brand: product.brand }
      ],
      _id: { $ne: productId },
      status: 'active'
    })
      .limit(8)
      .select('name images basePrice ratings')
      .sort('-ratings.average')
      .exec();

    res.json({ relatedProducts });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getFrequentlyBoughtTogether = async (req, res) => {
  try {
    const { productId } = req.params;

    const orders = await Order.find({
      'items.product': productId
    })
      .populate('items.product')
      .limit(100)
      .exec();

    const productCounts = {};

    orders.forEach(order => {
      order.items.forEach(item => {
        if (item.product && item.product._id.toString() !== productId) {
          const id = item.product._id.toString();
          productCounts[id] = (productCounts[id] || 0) + 1;
        }
      });
    });

    const sortedProducts = Object.entries(productCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([id]) => id);

    const products = await Product.find({
      _id: { $in: sortedProducts },
      status: 'active'
    })
      .select('name images basePrice ratings')
      .exec();

    res.json({ products });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
