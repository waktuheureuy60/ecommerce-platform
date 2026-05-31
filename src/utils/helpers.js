const crypto = require('crypto');

exports.generateOrderNumber = () => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substr(2, 9).toUpperCase();
  return `ORD-${timestamp}-${random}`;
};

exports.generateSKU = (productName, variantAttributes = {}) => {
  const prefix = productName.substring(0, 3).toUpperCase();
  const timestamp = Date.now().toString().slice(-6);
  const variantCode = Object.values(variantAttributes)
    .map(v => v.substring(0, 2).toUpperCase())
    .join('');
  return `${prefix}-${timestamp}${variantCode ? '-' + variantCode : ''}`;
};

exports.generateCouponCode = (length = 8) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < length; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

exports.generateShareToken = () => {
  return crypto.randomBytes(16).toString('hex');
};

exports.generateVerificationToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

exports.hashPassword = async (password) => {
  const bcrypt = require('bcrypt');
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

exports.comparePassword = async (password, hash) => {
  const bcrypt = require('bcrypt');
  return bcrypt.compare(password, hash);
};

exports.slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
};

exports.calculateDiscount = (price, discountType, discountValue, maxDiscount = null) => {
  let discount = 0;

  if (discountType === 'percentage') {
    discount = (price * discountValue) / 100;
    if (maxDiscount) {
      discount = Math.min(discount, maxDiscount);
    }
  } else if (discountType === 'fixed') {
    discount = Math.min(discountValue, price);
  }

  return discount;
};

exports.calculateTax = (amount, taxRate = 0.08) => {
  return amount * taxRate;
};

exports.formatCurrency = (amount, currency = 'USD') => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency
  }).format(amount);
};

exports.formatDate = (date, format = 'long') => {
  const options = format === 'long'
    ? { year: 'numeric', month: 'long', day: 'numeric' }
    : { year: 'numeric', month: '2-digit', day: '2-digit' };

  return new Intl.DateTimeFormat('en-US', options).format(new Date(date));
};

exports.paginate = (page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  return { skip, limit: parseInt(limit) };
};

exports.buildPaginationResponse = (data, total, page, limit) => {
  return {
    data,
    pagination: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit),
      hasNext: page * limit < total,
      hasPrev: page > 1
    }
  };
};

exports.sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  return input.trim().replace(/[<>]/g, '');
};

exports.validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

exports.validatePhone = (phone) => {
  const re = /^\+?[\d\s\-\(\)]+$/;
  return re.test(phone);
};

exports.generateRandomString = (length = 16) => {
  return crypto.randomBytes(length).toString('hex');
};

exports.sleep = (ms) => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

exports.chunk = (array, size) => {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
};

exports.unique = (array) => {
  return [...new Set(array)];
};

exports.groupBy = (array, key) => {
  return array.reduce((result, item) => {
    const group = item[key];
    if (!result[group]) {
      result[group] = [];
    }
    result[group].push(item);
    return result;
  }, {});
};

exports.sortBy = (array, key, order = 'asc') => {
  return array.sort((a, b) => {
    if (order === 'asc') {
      return a[key] > b[key] ? 1 : -1;
    } else {
      return a[key] < b[key] ? 1 : -1;
    }
  });
};

exports.calculatePercentageChange = (oldValue, newValue) => {
  if (oldValue === 0) return newValue > 0 ? 100 : 0;
  return ((newValue - oldValue) / oldValue) * 100;
};

exports.roundToDecimal = (number, decimals = 2) => {
  return Math.round(number * Math.pow(10, decimals)) / Math.pow(10, decimals);
};

exports.isValidObjectId = (id) => {
  const mongoose = require('mongoose');
  return mongoose.Types.ObjectId.isValid(id);
};

exports.generateInvoiceNumber = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `INV-${year}${month}-${random}`;
};

exports.calculateShippingCost = (weight, distance, shippingClass) => {
  let baseCost = 10;

  if (shippingClass === 'express') {
    baseCost = 25;
  } else if (shippingClass === 'overnight') {
    baseCost = 50;
  }

  const weightCost = weight > 5 ? (weight - 5) * 2 : 0;
  const distanceCost = distance > 100 ? (distance - 100) * 0.1 : 0;

  return baseCost + weightCost + distanceCost;
};

exports.estimateDeliveryDate = (shippingMethod) => {
  const now = new Date();
  let daysToAdd = 7;

  if (shippingMethod === 'express') {
    daysToAdd = 3;
  } else if (shippingMethod === 'overnight') {
    daysToAdd = 1;
  }

  now.setDate(now.getDate() + daysToAdd);
  return now;
};
