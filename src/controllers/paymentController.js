const paymentService = require('../services/paymentService');

exports.createPaymentIntent = async (req, res) => {
  try {
    const { amount, currency } = req.body;

    const paymentIntent = await paymentService.createPaymentIntent(
      amount,
      currency,
      { userId: req.user._id.toString() }
    );

    res.json({ clientSecret: paymentIntent.client_secret });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.confirmPayment = async (req, res) => {
  try {
    const { paymentIntentId } = req.body;

    const paymentIntent = await paymentService.confirmPayment(paymentIntentId);

    res.json({ message: 'Payment confirmed', paymentIntent });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.refundPayment = async (req, res) => {
  try {
    const { paymentIntentId, amount } = req.body;

    const refund = await paymentService.processRefund(paymentIntentId, amount);

    res.json({ message: 'Refund processed', refund });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getPaymentMethods = async (req, res) => {
  try {
    res.json({ paymentMethods: [] });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.addPaymentMethod = async (req, res) => {
  try {
    const { paymentMethodId } = req.body;

    if (!req.user.stripeCustomerId) {
      return res.status(400).json({ error: 'No Stripe customer ID' });
    }

    const paymentMethod = await paymentService.attachPaymentMethod(
      paymentMethodId,
      req.user.stripeCustomerId
    );

    res.json({ message: 'Payment method added', paymentMethod });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.removePaymentMethod = async (req, res) => {
  try {
    res.json({ message: 'Payment method removed' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
