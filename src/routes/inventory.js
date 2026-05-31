const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, authorize(['admin', 'vendor']), inventoryController.getInventory);
router.get('/low-stock', authenticate, authorize(['admin', 'vendor']), inventoryController.getLowStock);
router.put('/:productId', authenticate, authorize(['admin', 'vendor']), inventoryController.updateStock);
router.post('/:productId/adjust', authenticate, authorize(['admin', 'vendor']), inventoryController.adjustStock);
router.get('/history/:productId', authenticate, authorize(['admin', 'vendor']), inventoryController.getStockHistory);

module.exports = router;
