const express = require('express');
const router = express.Router();
const promotionController = require('../controllers/promotionController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', promotionController.getPromotions);
router.get('/:id', promotionController.getPromotionById);
router.post('/', authenticate, authorize(['admin']), promotionController.createPromotion);
router.put('/:id', authenticate, authorize(['admin']), promotionController.updatePromotion);
router.delete('/:id', authenticate, authorize(['admin']), promotionController.deletePromotion);
router.post('/apply', authenticate, promotionController.applyPromotion);

module.exports = router;
