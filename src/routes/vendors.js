const express = require('express');
const router = express.Router();
const vendorController = require('../controllers/vendorController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', vendorController.getVendors);
router.get('/profile', authenticate, authorize(['vendor']), vendorController.getVendorProfile);
router.get('/analytics', authenticate, authorize(['vendor']), vendorController.getVendorAnalytics);
router.get('/:id', vendorController.getVendorById);
router.post('/', authenticate, vendorController.createVendor);
router.put('/profile', authenticate, authorize(['vendor']), vendorController.updateVendor);
router.put('/:id/approve', authenticate, authorize(['admin']), vendorController.approveVendor);
router.put('/:id/reject', authenticate, authorize(['admin']), vendorController.rejectVendor);
router.put('/:id/suspend', authenticate, authorize(['admin']), vendorController.suspendVendor);

module.exports = router;
