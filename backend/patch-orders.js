require('dotenv').config();
const mongoose = require('mongoose');
const Order = require('./models/orderModel');
const Product = require('./models/productModel');

mongoose.connect(process.env.MONGO_URI).then(async () => {
    try {
        const orders = await Order.find({});
        let updatedCount = 0;
        
        for (const order of orders) {
            let changed = false;
            for (const item of order.items) {
                if (!item.image || item.image === '') {
                    const product = await Product.findById(item.productId);
                    if (product && product.images && product.images.length > 0) {
                        const primaryImage = product.images.find(img => img.isPrimary)?.url;
                        item.image = primaryImage || product.images[0].url || '';
                        changed = true;
                    }
                }
            }
            if (changed) {
                await order.save();
                updatedCount++;
            }
        }
        console.log(`SUCCESS! Backfilled images for ${updatedCount} orders.`);
    } catch (e) {
        console.log("ERROR:", e.message);
    }
    process.exit(0);
}).catch(console.error);
