const express = require('express');
const router = express.Router();
const refundController = require('../controllers/refundController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, refundController.getRefunds);
router.get('/:id', authenticate, refundController.getRefundById);
router.post('/', authenticate, refundController.createRefund);
router.put('/:id/status', authenticate, authorize(['admin']), refundController.updateRefundStatus);
router.post('/:id/cancel', authenticate, refundController.cancelRefund);

module.exports = router;
