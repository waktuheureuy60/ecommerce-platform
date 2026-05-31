const express = require('express');
const router = express.Router();
const recommendationController = require('../controllers/recommendationController');

router.get('/', recommendationController.getRecommendations);
router.get('/related/:productId', recommendationController.getRelatedProducts);
router.get('/frequently-bought/:productId', recommendationController.getFrequentlyBoughtTogether);

module.exports = router;
