const express = require('express');
const router = express.Router();
const wishlistController = require('../controllers/wishlistController');
const { authenticate } = require('../middleware/auth');

router.get('/', authenticate, wishlistController.getWishlist);
router.post('/items', authenticate, wishlistController.addItem);
router.delete('/items/:itemId', authenticate, wishlistController.removeItem);
router.post('/share', authenticate, wishlistController.generateShareLink);
router.get('/shared/:token', wishlistController.getSharedWishlist);

module.exports = router;
