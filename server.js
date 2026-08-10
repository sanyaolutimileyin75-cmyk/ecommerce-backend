import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { sequelize } from './models/index.js';

// Route imports
import productRoutes from './routes/products.js';
import deliveryOptionRoutes from './routes/deliveryOptions.js';
import cartItemRoutes from './routes/cartItems.js';
import orderRoutes from './routes/orders.js';
import resetRoutes from './routes/reset.js';
import statsRoutes from './routes/stats.js';
import paymentSummaryRoutes from './routes/paymentSummary.js';
import uploadRoutes from './routes/upload.js';
import authRoutes from './routes/auth.js';
import categoryRoutes from './routes/categories.js';
import reviewRoutes from './routes/reviews.js';

// Model imports (needed so sequelize.sync() creates tables)
import { Product } from './models/Product.js';
import { DeliveryOption } from './models/DeliveryOption.js';
import { CartItem } from './models/CartItem.js';
import { Order } from './models/Order.js';
import './models/Admin.js';
import './models/Category.js';
import './models/Review.js';

// Default data imports
import { defaultProducts } from './defaultData/defaultProducts.js';
import { defaultDeliveryOptions } from './defaultData/defaultDeliveryOptions.js';
import { defaultCart } from './defaultData/defaultCart.js';
import { defaultOrders } from './defaultData/defaultOrders.js';
import { seedDefaultAdmin } from './defaultData/defaultAdmin.js';
import { seedDefaultCategories } from './defaultData/defaultCategories.js';

import fs from 'fs';

const app = express();
const PORT = process.env.PORT || 3000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ===== CORS - allow any frontend to talk to this backend =====
app.use(cors({
  origin: '*',  // allows all origins - fine for public API
  credentials: false
}));
app.use(express.json());

// Serve images from the images folder
app.use('/images', express.static(path.join(__dirname, 'images')));

// Health check route (Render uses this to verify the server is alive)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Backend is running!' });
});

// Use routes
app.use('/api/products', productRoutes);
app.use('/api/delivery-options', deliveryOptionRoutes);
app.use('/api/cart-items', cartItemRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reset', resetRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/payment-summary', paymentSummaryRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/reviews', reviewRoutes);

// Serve static files from the dist folder (if frontend is also built here)
app.use(express.static(path.join(__dirname, 'dist')));

// Catch-all route - but ONLY for non-API paths
app.get('*', (req, res) => {
  // Don't catch API routes
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }

  const indexPath = path.join(__dirname, 'dist', 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(404).send('index.html not found - frontend not deployed here');
  }
});

// Error handling middleware
/* eslint-disable no-unused-vars */
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});
/* eslint-enable no-unused-vars */

// ===== Initialize database and start server =====
async function startServer() {
  try {
    // Test the database connection
    await sequelize.authenticate();
    console.log('✓ Database connection established');

    // Sync database (creates tables if they don't exist)
    await sequelize.sync();
    console.log('✓ Database synced');

    // Seed default data if products table is empty
    const productCount = await Product.count();
    if (productCount === 0) {
      const timestamp = Date.now();

      const productsWithTimestamps = defaultProducts.map((product, index) => ({
        ...product,
        createdAt: new Date(timestamp + index),
        updatedAt: new Date(timestamp + index)
      }));

      const deliveryOptionsWithTimestamps = defaultDeliveryOptions.map((option, index) => ({
        ...option,
        createdAt: new Date(timestamp + index),
        updatedAt: new Date(timestamp + index)
      }));

      const cartItemsWithTimestamps = defaultCart.map((item, index) => ({
        ...item,
        createdAt: new Date(timestamp + index),
        updatedAt: new Date(timestamp + index)
      }));

      const ordersWithTimestamps = defaultOrders.map((order, index) => ({
        ...order,
        createdAt: new Date(timestamp + index),
        updatedAt: new Date(timestamp + index)
      }));

      await Product.bulkCreate(productsWithTimestamps);
      await DeliveryOption.bulkCreate(deliveryOptionsWithTimestamps);
      await CartItem.bulkCreate(cartItemsWithTimestamps);
      await Order.bulkCreate(ordersWithTimestamps);

      console.log('✓ Default products/orders seeded');
    }

    // Seed admin & categories (safe to run every time - they check first)
    await seedDefaultAdmin();
    await seedDefaultCategories();

    // Start listening
    app.listen(PORT, () => {
      console.log(`🚀 Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();