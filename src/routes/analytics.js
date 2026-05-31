const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/dashboard', authenticate, authorize(['admin']), analyticsController.getDashboard);
router.get('/sales', authenticate, authorize(['admin']), analyticsController.getSalesAnalytics);
router.get('/products', authenticate, authorize(['admin']), analyticsController.getProductAnalytics);
router.get('/customers', authenticate, authorize(['admin']), analyticsController.getCustomerAnalytics);
router.get('/revenue', authenticate, authorize(['admin']), analyticsController.getRevenueAnalytics);

module.exports = router;
