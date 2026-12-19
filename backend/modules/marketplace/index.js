const express = require('express');
const productRoutes = require('../../routes/productRoutes');
const orderRoutes = require('../../routes/orderRoutes');
const mainCategoryRoutes = require('../../routes/mainCategoryRoutes');
const subCategoryRoutes = require('../../routes/subCategoryRoutes');
const subSubCategoryRoutes = require('../../routes/subSubCategoryRoutes');
const saleRoutes = require('../../routes/saleRoutes');
const brandRoutes = require('../../routes/brandRoutes');
const couponRoutes = require('../../routes/couponCodeRoutes');
const paystackRoutes = require('../../routes/paystackRoutes');
const walletRoutes = require('../../routes/walletRoutes');
const subscriptionRoutes = require('../../routes/subscriptionRoutes');
const disputeRoutes = require('../../routes/disputeRoutes');
const customerWalletRoutes = require('../../routes/customerWalletRoutes');
const deliveryPersonRoutes = require('../../routes/deliveryPersonRoutes');
const assistantRoutes = require('../../routes/assistantRoutes');
const siteSettingRoutes = require('../../routes/siteSettingRoutes');
const contactRoutes = require('../../routes/contactRoutes');
const newsletterRoutes = require('../../routes/newsletterRoutes');
const { createProductLimiter, searchLimiter, orderLimiter } = require('../../utils/security');

module.exports = {
  DOMAIN: 'marketplace',
  registerRoutes(app) {
    app.use('/api/products/create-product', createProductLimiter);
    app.use('/api/products/search', searchLimiter);
    app.use('/api/products', productRoutes);
    app.use('/api/orders', orderLimiter, orderRoutes);
    app.use('/api/categories', mainCategoryRoutes);
    app.use('/api/subcategories', subCategoryRoutes);
    app.use('/api/sub-subcategories', subSubCategoryRoutes);
    app.use('/api/sales', saleRoutes);
    app.use('/api/brands', brandRoutes);
    app.use('/api/coupons', couponRoutes);
    app.use('/api/paystack', paystackRoutes);
    app.use('/api/wallet', walletRoutes);
    app.use('/api/subscriptions', subscriptionRoutes);
    app.use('/api/disputes', disputeRoutes);
    app.use('/api/customer-wallet', customerWalletRoutes);
    app.use('/api/delivery-personnel', deliveryPersonRoutes);
    app.use('/api/assistant', assistantRoutes);
    app.use('/api/settings', siteSettingRoutes);
    app.use('/api/support', contactRoutes);
    app.use('/api/newsletter', newsletterRoutes);
  },
};
