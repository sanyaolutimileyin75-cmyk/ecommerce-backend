import express from 'express';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    // Count all products
    const totalProducts = await Product.count();

    // Get all orders
    const orders = await Order.findAll();
    const totalOrders = orders.length;

    // Sum up all order totals for revenue
    const totalRevenueCents = orders.reduce((sum, order) => {
      return sum + order.totalCostCents;
    }, 0);

    res.json({
      totalProducts,
      totalOrders,
      totalRevenueCents
    });
  } catch (error) {
    console.error('Failed to load stats:', error);
    res.status(500).json({ error: 'Failed to load stats' });
  }
});

export default router;