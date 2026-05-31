const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhookController');

router.post('/stripe', express.raw({ type: 'application/json' }), webhookController.handleStripeWebhook);
router.post('/shipment', webhookController.handleShipmentWebhook);
router.post('/inventory', webhookController.handleInventoryWebhook);

module.exports = router;
