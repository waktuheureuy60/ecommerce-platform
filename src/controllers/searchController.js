const searchService = require('../services/searchService');

exports.search = async (req, res) => {
  try {
    const { q, ...filters } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Search query required' });
    }

    const results = await searchService.searchProducts(q, filters);

    await searchService.trackSearch(q, req.user?._id, results.total);

    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.autocomplete = async (req, res) => {
  try {
    const { q, limit } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Query required' });
    }

    const suggestions = await searchService.autocomplete(q, limit);

    res.json({ suggestions });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getFacets = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Query required' });
    }

    const facets = await searchService.getFacets(q);

    res.json({ facets });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getSuggestions = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Query required' });
    }

    const suggestions = await searchService.getSuggestions(q);

    res.json({ suggestions });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getPopularSearches = async (req, res) => {
  try {
    const { limit } = req.query;

    const searches = await searchService.getPopularSearches(limit);

    res.json({ searches });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getTrendingSearches = async (req, res) => {
  try {
    const { limit } = req.query;

    const searches = await searchService.getTrendingSearches(limit);

    res.json({ searches });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getSearchHistory = async (req, res) => {
  try {
    const { limit } = req.query;

    const history = await searchService.getUserSearchHistory(req.user._id, limit);

    res.json({ history });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
