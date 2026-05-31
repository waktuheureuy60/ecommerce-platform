const Refund = require('../models/Refund');
const Order = require('../models/Order');

exports.getRefunds = async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const filter = {};

    if (req.user.role !== 'admin') {
      filter.user = req.user._id;
    }

    if (status) filter.status = status;

    const refunds = await Refund.find(filter)
      .populate('order', 'orderNumber total')
      .populate('user', 'firstName lastName email')
      .sort('-createdAt')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const count = await Refund.countDocuments(filter);

    res.json({
      refunds,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getRefundById = async (req, res) => {
  try {
    const refund = await Refund.findById(req.params.id)
      .populate('order')
      .populate('user', 'firstName lastName email')
      .populate('items.product', 'name images');

    if (!refund) {
      return res.status(404).json({ error: 'Refund not found' });
    }

    if (req.user.role !== 'admin' && refund.user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    res.json({ refund });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createRefund = async (req, res) => {
  try {
    const { orderId, items, reason, notes, images } = req.body;

    const order = await Order.findOne({
      _id: orderId,
      user: req.user._id
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status !== 'delivered') {
      return res.status(400).json({ error: 'Only delivered orders can be refunded' });
    }

    const refundAmount = items.reduce((sum, item) => {
      const orderItem = order.items.find(oi => oi.product.toString() === item.product);
      return sum + (orderItem ? orderItem.price * item.quantity : 0);
    }, 0);

    const refund = new Refund({
      order: orderId,
      user: req.user._id,
      items,
      refundAmount,
      reason,
      notes,
      images,
      requestedBy: req.user._id
    });

    refund.timeline.push({
      status: 'pending',
      note: 'Refund request submitted',
      updatedBy: req.user._id
    });

    await refund.save();

    res.status(201).json({ message: 'Refund request created successfully', refund });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateRefundStatus = async (req, res) => {
  try {
    const { status, adminNotes } = req.body;

    const refund = await Refund.findById(req.params.id);

    if (!refund) {
      return res.status(404).json({ error: 'Refund not found' });
    }

    refund.status = status;
    refund.adminNotes = adminNotes;
    refund.processedBy = req.user._id;
    refund.processedAt = new Date();
    refund.updatedAt = Date.now();

    refund.timeline.push({
      status,
      note: adminNotes || `Status updated to ${status}`,
      updatedBy: req.user._id
    });

    await refund.save();

    if (status === 'approved') {
      const order = await Order.findById(refund.order);
      order.status = 'refunded';
      order.paymentStatus = 'refunded';
      await order.save();
    }

    res.json({ message: 'Refund status updated successfully', refund });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.cancelRefund = async (req, res) => {
  try {
    const refund = await Refund.findById(req.params.id);

    if (!refund) {
      return res.status(404).json({ error: 'Refund not found' });
    }

    if (refund.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    if (refund.status !== 'pending') {
      return res.status(400).json({ error: 'Only pending refunds can be cancelled' });
    }

    refund.status = 'rejected';
    refund.timeline.push({
      status: 'rejected',
      note: 'Cancelled by customer',
      updatedBy: req.user._id
    });

    await refund.save();

    res.json({ message: 'Refund cancelled successfully', refund });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
