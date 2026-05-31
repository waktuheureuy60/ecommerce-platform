const reportService = require('../services/reportService');

exports.getSalesReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'Start date and end date are required' });
    }

    const report = await reportService.generateSalesReport(startDate, endDate);

    res.json({ report });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getCustomerReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'Start date and end date are required' });
    }

    const report = await reportService.generateCustomerReport(startDate, endDate);

    res.json({ report });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getProductReport = async (req, res) => {
  try {
    const report = await reportService.generateProductReport();

    res.json({ report });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getInventoryReport = async (req, res) => {
  try {
    const report = await reportService.generateInventoryReport();

    res.json({ report });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getReviewReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'Start date and end date are required' });
    }

    const report = await reportService.generateReviewReport(startDate, endDate);

    res.json({ report });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getOrderReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'Start date and end date are required' });
    }

    const report = await reportService.generateOrderReport(startDate, endDate);

    res.json({ report });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getFullReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'Start date and end date are required' });
    }

    const report = await reportService.generateFullReport(startDate, endDate);

    res.json({ report });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
