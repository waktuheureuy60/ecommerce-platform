const Order = require('../models/Order');
const Product = require('../models/Product');
const emailService = require('./emailService');
const notificationController = require('../controllers/notificationController');

class OrderService {
  async createOrder(userId, cartItems, shippingAddress, billingAddress, paymentMethod, customerNotes) {
    const orderItems = cartItems.map(item => ({
      product: item.product._id,
      variant: item.variant,
      name: item.product.name,
      sku: item.product.variants?.[0]?.sku || 'N/A',
      quantity: item.quantity,
      price: item.price,
      total: item.price * item.quantity,
      image: item.product.images[0]
    }));

    const subtotal = orderItems.reduce((sum, item) => sum + item.total, 0);
    const tax = subtotal * 0.08;
    const shippingCost = this.calculateShipping(orderItems);
    const total = subtotal + tax + shippingCost;

    const orderNumber = this.generateOrderNumber();

    const order = new Order({
      orderNumber,
      user: userId,
      items: orderItems,
      subtotal,
      tax,
      shipping: { cost: shippingCost },
      total,
      paymentMethod,
      shippingAddress,
      billingAddress,
      customerNotes
    });

    await order.save();

    for (const item of cartItems) {
      await Product.findByIdAndUpdate(item.product._id, {
        $inc: { totalStock: -item.quantity, salesCount: 1 }
      });
    }

    return order;
  }

  async updateOrderStatus(orderId, status, note, updatedBy) {
    const order = await Order.findById(orderId);

    if (!order) {
      throw new Error('Order not found');
    }

    order.status = status;
    order.timeline.push({
      status,
      note,
      updatedBy
    });

    await order.save();

    await notificationController.createNotification(
      order.user,
      'order',
      'Order Status Updated',
      `Your order ${order.orderNumber} status has been updated to ${status}`,
      { orderId: order._id, status }
    );

    if (status === 'shipped') {
      await emailService.sendShippingNotification(order.user.email, order);
    }

    return order;
  }

  async cancelOrder(orderId, userId, isAdmin = false) {
    const order = await Order.findById(orderId);

    if (!order) {
      throw new Error('Order not found');
    }

    if (!isAdmin && order.user.toString() !== userId.toString()) {
      throw new Error('Not authorized');
    }

    if (order.status === 'shipped' || order.status === 'delivered') {
      throw new Error('Cannot cancel shipped or delivered orders');
    }

    order.status = 'cancelled';
    order.timeline.push({
      status: 'cancelled',
      note: 'Order cancelled',
      updatedBy: userId
    });

    await order.save();

    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { totalStock: item.quantity, salesCount: -1 }
      });
    }

    return order;
  }

  calculateShipping(items) {
    const totalWeight = items.reduce((sum, item) => sum + (item.weight || 1) * item.quantity, 0);

    let baseCost = 10;

    if (totalWeight > 10) {
      baseCost += (totalWeight - 10) * 2;
    }

    return baseCost;
  }

  generateOrderNumber() {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substr(2, 9).toUpperCase();
    return `ORD-${timestamp}-${random}`;
  }

  async getOrderStats(userId, isAdmin = false) {
    const filter = isAdmin ? {} : { user: userId };

    const totalOrders = await Order.countDocuments(filter);

    const ordersByStatus = await Order.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const totalSpent = await Order.aggregate([
      { $match: { ...filter, paymentStatus: 'paid' } },
      {
        $group: {
          _id: null,
          total: { $sum: '$total' }
        }
      }
    ]);

    return {
      totalOrders,
      ordersByStatus,
      totalSpent: totalSpent[0]?.total || 0
    };
  }

  async getRecentOrders(userId, limit = 5) {
    return Order.find({ user: userId })
      .populate('items.product', 'name images')
      .sort('-createdAt')
      .limit(limit)
      .exec();
  }

  async trackOrder(orderId) {
    const order = await Order.findById(orderId)
      .populate('user', 'firstName lastName email')
      .populate('items.product', 'name images');

    if (!order) {
      throw new Error('Order not found');
    }

    return {
      orderNumber: order.orderNumber,
      status: order.status,
      timeline: order.timeline,
      shipping: order.shipping,
      estimatedDelivery: order.shipping.estimatedDelivery
    };
  }
}

module.exports = new OrderService();
