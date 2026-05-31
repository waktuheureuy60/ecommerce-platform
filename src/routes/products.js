const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', productController.getProducts);
router.get('/search', productController.searchProducts);
router.get('/featured', productController.getFeaturedProducts);
router.get('/trending', productController.getTrendingProducts);
router.get('/category/:categoryId', productController.getProductsByCategory);
router.get('/:id', productController.getProductById);
router.get('/slug/:slug', productController.getProductBySlug);

router.post('/', authenticate, authorize(['admin', 'vendor']), upload.array('images', 10), productController.createProduct);
router.put('/:id', authenticate, authorize(['admin', 'vendor']), upload.array('images', 10), productController.updateProduct);
router.delete('/:id', authenticate, authorize(['admin', 'vendor']), productController.deleteProduct);

router.post('/:id/variants', authenticate, authorize(['admin', 'vendor']), productController.addVariant);
router.put('/:id/variants/:variantId', authenticate, authorize(['admin', 'vendor']), productController.updateVariant);
router.delete('/:id/variants/:variantId', authenticate, authorize(['admin', 'vendor']), productController.deleteVariant);

module.exports = router;
