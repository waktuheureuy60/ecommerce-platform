const Product = require('../models/Product');
const Category = require('../models/Category');

exports.getProducts = async (req, res) => {
  try {
    const { page = 1, limit = 20, sort = '-createdAt', category, minPrice, maxPrice, brand } = req.query;

    const filter = { status: 'active' };

    if (category) filter.category = category;
    if (brand) filter.brand = brand;
    if (minPrice || maxPrice) {
      filter.basePrice = {};
      if (minPrice) filter.basePrice.$gte = parseFloat(minPrice);
      if (maxPrice) filter.basePrice.$lte = parseFloat(maxPrice);
    }

    const products = await Product.find(filter)
      .populate('category', 'name slug')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const count = await Product.countDocuments(filter);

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

exports.searchProducts = async (req, res) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Search query required' });
    }

    const products = await Product.find({
      $text: { $search: q },
      status: 'active'
    })
      .populate('category', 'name slug')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const count = await Product.countDocuments({
      $text: { $search: q },
      status: 'active'
    });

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

exports.getFeaturedProducts = async (req, res) => {
  try {
    const products = await Product.find({ featured: true, status: 'active' })
      .populate('category', 'name slug')
      .limit(10)
      .exec();

    res.json({ products });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getTrendingProducts = async (req, res) => {
  try {
    const products = await Product.find({ status: 'active' })
      .populate('category', 'name slug')
      .sort('-salesCount -viewCount')
      .limit(10)
      .exec();

    res.json({ products });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getProductsByCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { page = 1, limit = 20, sort = '-createdAt' } = req.query;

    const products = await Product.find({ category: categoryId, status: 'active' })
      .populate('category', 'name slug')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const count = await Product.countDocuments({ category: categoryId, status: 'active' });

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

exports.getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('category', 'name slug')
      .populate('vendor', 'firstName lastName email');

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    product.viewCount += 1;
    await product.save();

    res.json({ product });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getProductBySlug = async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug })
      .populate('category', 'name slug')
      .populate('vendor', 'firstName lastName email');

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    product.viewCount += 1;
    await product.save();

    res.json({ product });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createProduct = async (req, res) => {
  try {
    const productData = req.body;

    if (req.files && req.files.length > 0) {
      productData.images = req.files.map(file => file.path);
    }

    if (req.user.role === 'vendor') {
      productData.vendor = req.user._id;
    }

    const product = new Product(productData);
    await product.save();

    await Category.findByIdAndUpdate(product.category, {
      $inc: { productCount: 1 }
    });

    res.status(201).json({ message: 'Product created successfully', product });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    if (req.user.role === 'vendor' && product.vendor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const updateData = req.body;

    if (req.files && req.files.length > 0) {
      updateData.images = req.files.map(file => file.path);
    }

    Object.assign(product, updateData);
    await product.save();

    res.json({ message: 'Product updated successfully', product });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    if (req.user.role === 'vendor' && product.vendor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    product.status = 'archived';
    await product.save();

    await Category.findByIdAndUpdate(product.category, {
      $inc: { productCount: -1 }
    });

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.addVariant = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    product.variants.push(req.body);
    await product.save();

    res.status(201).json({ message: 'Variant added successfully', product });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateVariant = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const variant = product.variants.id(req.params.variantId);
    if (!variant) {
      return res.status(404).json({ error: 'Variant not found' });
    }

    Object.assign(variant, req.body);
    await product.save();

    res.json({ message: 'Variant updated successfully', product });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteVariant = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    product.variants.id(req.params.variantId).remove();
    await product.save();

    res.json({ message: 'Variant deleted successfully', product });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
