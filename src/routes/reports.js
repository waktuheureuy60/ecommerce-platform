const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/sales', authenticate, authorize(['admin']), reportController.getSalesReport);
router.get('/customers', authenticate, authorize(['admin']), reportController.getCustomerReport);
router.get('/products', authenticate, authorize(['admin']), reportController.getProductReport);
router.get('/inventory', authenticate, authorize(['admin']), reportController.getInventoryReport);
router.get('/reviews', authenticate, authorize(['admin']), reportController.getReviewReport);
router.get('/orders', authenticate, authorize(['admin']), reportController.getOrderReport);
router.get('/full', authenticate, authorize(['admin']), reportController.getFullReport);

module.exports = router;
