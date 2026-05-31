const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, orderController.getUserOrders);
router.get('/admin/all', authenticate, authorize(['admin']), orderController.getAllOrders);
router.get('/:id', authenticate, orderController.getOrderById);
router.post('/', authenticate, orderController.createOrder);
router.put('/:id/status', authenticate, authorize(['admin']), orderController.updateOrderStatus);
router.post('/:id/cancel', authenticate, orderController.cancelOrder);
router.post('/:id/refund', authenticate, authorize(['admin']), orderController.refundOrder);

module.exports = router;
