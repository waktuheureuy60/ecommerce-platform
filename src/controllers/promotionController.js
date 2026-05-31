const Promotion = require('../models/Promotion');

exports.getPromotions = async (req, res) => {
  try {
    const { active } = req.query;
    const filter = {};

    if (active === 'true') {
      const now = new Date();
      filter.isActive = true;
      filter.startDate = { $lte: now };
      filter.endDate = { $gte: now };
    }

    const promotions = await Promotion.find(filter)
      .populate('applicableProducts', 'name images basePrice')
      .populate('applicableCategories', 'name slug')
      .sort('-priority -startDate')
      .exec();

    res.json({ promotions });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getPromotionById = async (req, res) => {
  try {
    const promotion = await Promotion.findById(req.params.id)
      .populate('applicableProducts', 'name images basePrice')
      .populate('applicableCategories', 'name slug');

    if (!promotion) {
      return res.status(404).json({ error: 'Promotion not found' });
    }

    res.json({ promotion });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createPromotion = async (req, res) => {
  try {
    const promotionData = { ...req.body, createdBy: req.user._id };
    const promotion = new Promotion(promotionData);
    await promotion.save();

    res.status(201).json({ message: 'Promotion created successfully', promotion });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updatePromotion = async (req, res) => {
  try {
    const promotion = await Promotion.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    if (!promotion) {
      return res.status(404).json({ error: 'Promotion not found' });
    }

    res.json({ message: 'Promotion updated successfully', promotion });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deletePromotion = async (req, res) => {
  try {
    const promotion = await Promotion.findById(req.params.id);

    if (!promotion) {
      return res.status(404).json({ error: 'Promotion not found' });
    }

    promotion.isActive = false;
    await promotion.save();

    res.json({ message: 'Promotion deactivated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.applyPromotion = async (req, res) => {
  try {
    const { promotionId, cartTotal, products } = req.body;

    const promotion = await Promotion.findById(promotionId);

    if (!promotion || !promotion.isValid()) {
      return res.status(400).json({ error: 'Invalid or expired promotion' });
    }

    if (cartTotal < promotion.minPurchase) {
      return res.status(400).json({
        error: `Minimum purchase of $${promotion.minPurchase} required`
      });
    }

    let discount = 0;

    if (promotion.discountType === 'percentage') {
      discount = (cartTotal * promotion.discountValue) / 100;
      if (promotion.maxDiscount) {
        discount = Math.min(discount, promotion.maxDiscount);
      }
    } else if (promotion.discountType === 'fixed') {
      discount = promotion.discountValue;
    }

    res.json({
      discount,
      finalTotal: cartTotal - discount,
      promotion: {
        id: promotion._id,
        name: promotion.name,
        type: promotion.type
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
