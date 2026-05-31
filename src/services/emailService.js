const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

exports.sendVerificationEmail = async (email, token) => {
  const verificationUrl = `${process.env.APP_URL}/verify/${token}`;

  const mailOptions = {
    from: process.env.SMTP_FROM || 'noreply@ecommerce.com',
    to: email,
    subject: 'Verify Your Email',
    html: `
      <h1>Email Verification</h1>
      <p>Please click the link below to verify your email address:</p>
      <a href="${verificationUrl}">${verificationUrl}</a>
      <p>This link will expire in 24 hours.</p>
    `
  };

  await transporter.sendMail(mailOptions);
};

exports.sendPasswordResetEmail = async (email, token) => {
  const resetUrl = `${process.env.APP_URL}/reset-password/${token}`;

  const mailOptions = {
    from: process.env.SMTP_FROM || 'noreply@ecommerce.com',
    to: email,
    subject: 'Password Reset Request',
    html: `
      <h1>Password Reset</h1>
      <p>You requested a password reset. Click the link below to reset your password:</p>
      <a href="${resetUrl}">${resetUrl}</a>
      <p>This link will expire in 1 hour.</p>
      <p>If you did not request this, please ignore this email.</p>
    `
  };

  await transporter.sendMail(mailOptions);
};

exports.sendOrderConfirmation = async (email, order) => {
  const mailOptions = {
    from: process.env.SMTP_FROM || 'noreply@ecommerce.com',
    to: email,
    subject: `Order Confirmation - ${order.orderNumber}`,
    html: `
      <h1>Order Confirmed</h1>
      <p>Thank you for your order!</p>
      <p>Order Number: ${order.orderNumber}</p>
      <p>Total: $${order.total.toFixed(2)}</p>
      <p>We'll send you another email when your order ships.</p>
    `
  };

  await transporter.sendMail(mailOptions);
};

exports.sendShippingNotification = async (email, order) => {
  const mailOptions = {
    from: process.env.SMTP_FROM || 'noreply@ecommerce.com',
    to: email,
    subject: `Your Order Has Shipped - ${order.orderNumber}`,
    html: `
      <h1>Order Shipped</h1>
      <p>Your order has been shipped!</p>
      <p>Order Number: ${order.orderNumber}</p>
      <p>Tracking Number: ${order.shipping.trackingNumber}</p>
      <p>Carrier: ${order.shipping.carrier}</p>
    `
  };

  await transporter.sendMail(mailOptions);
};
