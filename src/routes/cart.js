const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const { authenticate } = require('../middleware/auth');

router.get('/', authenticate, cartController.getCart);
router.post('/items', authenticate, cartController.addItem);
router.put('/items/:itemId', authenticate, cartController.updateItem);
router.delete('/items/:itemId', authenticate, cartController.removeItem);
router.post('/apply-coupon', authenticate, cartController.applyCoupon);
router.delete('/coupon', authenticate, cartController.removeCoupon);
router.delete('/', authenticate, cartController.clearCart);

module.exports = router;
