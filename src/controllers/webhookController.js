exports.handleStripeWebhook = async (req, res) => {
  const sig = req.headers['stripe-signature'];

  try {
    res.json({ received: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.handleShipmentWebhook = async (req, res) => {
  try {
    res.json({ received: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.handleInventoryWebhook = async (req, res) => {
  try {
    res.json({ received: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
