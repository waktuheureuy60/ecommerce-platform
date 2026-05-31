const Joi = require('joi');

const productSchema = Joi.object({
  name: Joi.string().required().min(3).max(200),
  slug: Joi.string().required().lowercase(),
  description: Joi.string().required().min(10),
  shortDescription: Joi.string().max(500),
  category: Joi.string().required(),
  subcategory: Joi.string(),
  brand: Joi.string(),
  basePrice: Joi.number().required().min(0),
  compareAtPrice: Joi.number().min(0),
  costPrice: Joi.number().min(0),
  images: Joi.array().items(Joi.string()).min(1).required(),
  tags: Joi.array().items(Joi.string()),
  status: Joi.string().valid('draft', 'active', 'archived'),
  featured: Joi.boolean(),
  lowStockThreshold: Joi.number().min(0),
  specifications: Joi.object(),
  shippingClass: Joi.string().valid('standard', 'express', 'heavy', 'fragile'),
  taxable: Joi.boolean()
});

const orderSchema = Joi.object({
  shippingAddress: Joi.object({
    firstName: Joi.string().required(),
    lastName: Joi.string().required(),
    street: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zipCode: Joi.string().required(),
    country: Joi.string().required(),
    phone: Joi.string().required()
  }).required(),
  billingAddress: Joi.object({
    firstName: Joi.string().required(),
    lastName: Joi.string().required(),
    street: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zipCode: Joi.string().required(),
    country: Joi.string().required()
  }).required(),
  paymentMethod: Joi.string().required(),
  customerNotes: Joi.string().max(500)
});

const reviewSchema = Joi.object({
  productId: Joi.string().required(),
  rating: Joi.number().required().min(1).max(5),
  title: Joi.string().required().min(3).max(100),
  comment: Joi.string().required().min(10).max(1000),
  orderId: Joi.string()
});

const categorySchema = Joi.object({
  name: Joi.string().required().min(2).max(100),
  slug: Joi.string().required().lowercase(),
  description: Joi.string().max(500),
  parent: Joi.string(),
  image: Joi.string(),
  icon: Joi.string(),
  order: Joi.number().min(0),
  isActive: Joi.boolean()
});

const couponSchema = Joi.object({
  code: Joi.string().required().uppercase().min(4).max(20),
  description: Joi.string(),
  type: Joi.string().required().valid('percentage', 'fixed', 'freeShipping'),
  value: Joi.number().required().min(0),
  minPurchase: Joi.number().min(0),
  maxDiscount: Joi.number().min(0),
  usageLimit: Joi.object({
    total: Joi.number().min(1),
    perUser: Joi.number().min(1)
  }),
  applicableProducts: Joi.array().items(Joi.string()),
  applicableCategories: Joi.array().items(Joi.string()),
  excludedProducts: Joi.array().items(Joi.string()),
  startDate: Joi.date().required(),
  endDate: Joi.date().required().greater(Joi.ref('startDate')),
  isActive: Joi.boolean()
});

const vendorSchema = Joi.object({
  businessName: Joi.string().required().min(2).max(200),
  businessType: Joi.string().required().valid('individual', 'company', 'partnership'),
  taxId: Joi.string().required(),
  businessAddress: Joi.object({
    street: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zipCode: Joi.string().required(),
    country: Joi.string().required()
  }).required(),
  bankAccount: Joi.object({
    accountNumber: Joi.string().required(),
    routingNumber: Joi.string().required(),
    accountHolderName: Joi.string().required()
  })
});

const validateProduct = (data) => {
  return productSchema.validate(data, { abortEarly: false });
};

const validateOrder = (data) => {
  return orderSchema.validate(data, { abortEarly: false });
};

const validateReview = (data) => {
  return reviewSchema.validate(data, { abortEarly: false });
};

const validateCategory = (data) => {
  return categorySchema.validate(data, { abortEarly: false });
};

const validateCoupon = (data) => {
  return couponSchema.validate(data, { abortEarly: false });
};

const validateVendor = (data) => {
  return vendorSchema.validate(data, { abortEarly: false });
};

module.exports = {
  validateProduct,
  validateOrder,
  validateReview,
  validateCategory,
  validateCoupon,
  validateVendor
};
