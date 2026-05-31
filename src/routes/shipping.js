const express = require('express');
const router = express.Router();
const shippingController = require('../controllers/shippingController');
const { authenticate, authorize } = require('../middleware/auth');

router.post('/calculate', shippingController.calculateShipping);
router.get('/methods', shippingController.getShippingMethods);
router.post('/track/:orderId', authenticate, shippingController.trackShipment);
router.post('/label/:orderId', authenticate, authorize(['admin']), shippingController.generateLabel);

module.exports = router;
