const Wishlist = require('../models/Wishlist');
const crypto = require('crypto');

exports.getWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({ user: req.user._id })
      .populate('items.product', 'name images basePrice status');

    if (!wishlist) {
      return res.json({ wishlist: { items: [] } });
    }

    res.json({ wishlist });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.addItem = async (req, res) => {
  try {
    const { productId, notifyOnSale, notifyOnRestock } = req.body;

    let wishlist = await Wishlist.findOne({ user: req.user._id });

    if (!wishlist) {
      wishlist = new Wishlist({ user: req.user._id, items: [] });
    }

    const existingItem = wishlist.items.find(
      item => item.product.toString() === productId
    );

    if (existingItem) {
      return res.status(400).json({ error: 'Product already in wishlist' });
    }

    wishlist.items.push({
      product: productId,
      notifyOnSale,
      notifyOnRestock
    });

    await wishlist.save();
    await wishlist.populate('items.product', 'name images basePrice');

    res.json({ message: 'Item added to wishlist', wishlist });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.removeItem = async (req, res) => {
  try {
    const { itemId } = req.params;

    const wishlist = await Wishlist.findOne({ user: req.user._id });

    if (!wishlist) {
      return res.status(404).json({ error: 'Wishlist not found' });
    }

    wishlist.items = wishlist.items.filter(
      item => item._id.toString() !== itemId
    );

    await wishlist.save();
    await wishlist.populate('items.product', 'name images basePrice');

    res.json({ message: 'Item removed from wishlist', wishlist });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.generateShareLink = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({ user: req.user._id });

    if (!wishlist) {
      return res.status(404).json({ error: 'Wishlist not found' });
    }

    wishlist.isPublic = true;
    wishlist.shareToken = crypto.randomBytes(16).toString('hex');
    await wishlist.save();

    const shareUrl = `${process.env.APP_URL}/wishlist/shared/${wishlist.shareToken}`;

    res.json({ message: 'Share link generated', shareUrl });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getSharedWishlist = async (req, res) => {
  try {
    const { token } = req.params;

    const wishlist = await Wishlist.findOne({ shareToken: token, isPublic: true })
      .populate('items.product', 'name images basePrice status')
      .populate('user', 'firstName lastName');

    if (!wishlist) {
      return res.status(404).json({ error: 'Wishlist not found' });
    }

    res.json({ wishlist });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
