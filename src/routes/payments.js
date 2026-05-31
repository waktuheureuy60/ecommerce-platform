const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authenticate } = require('../middleware/auth');

router.post('/create-intent', authenticate, paymentController.createPaymentIntent);
router.post('/confirm', authenticate, paymentController.confirmPayment);
router.post('/refund', authenticate, paymentController.refundPayment);
router.get('/methods', authenticate, paymentController.getPaymentMethods);
router.post('/methods', authenticate, paymentController.addPaymentMethod);
router.delete('/methods/:id', authenticate, paymentController.removePaymentMethod);

module.exports = router;
