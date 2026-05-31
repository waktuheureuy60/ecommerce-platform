const express = require('express');
const router = express.Router();
const searchController = require('../controllers/searchController');
const { authenticate } = require('../middleware/auth');

router.get('/', searchController.search);
router.get('/autocomplete', searchController.autocomplete);
router.get('/facets', searchController.getFacets);
router.get('/suggestions', searchController.getSuggestions);
router.get('/popular', searchController.getPopularSearches);
router.get('/trending', searchController.getTrendingSearches);
router.get('/history', authenticate, searchController.getSearchHistory);

module.exports = router;
