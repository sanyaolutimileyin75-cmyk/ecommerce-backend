import express from 'express';
import { Review } from '../models/Review.js';
import { Product } from '../models/Product.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Helper: recalculate a product's average rating based on its reviews
async function recalculateProductRating(productId) {
  const reviews = await Review.findAll({ where: { productId } });

  const product = await Product.findByPk(productId);
  if (!product) return;

  if (reviews.length === 0) {
    // No reviews - reset to defaults
    product.rating = { stars: 0, count: 0 };
  } else {
    // Calculate average, rounded to 1 decimal place
    const total = reviews.reduce((sum, r) => sum + r.rating, 0);
    const average = Math.round((total / reviews.length) * 10) / 10;

    product.rating = {
      stars: average,
      count: reviews.length
    };
  }

  await product.save();
}

// GET /api/reviews?productId=xxx - list reviews for a product
router.get('/', async (req, res) => {
  try {
    const { productId } = req.query;

    if (!productId) {
      return res.status(400).json({ error: 'productId is required' });
    }

    const reviews = await Review.findAll({
      where: { productId },
      order: [['createdAt', 'DESC']] // newest first
    });

    res.json(reviews);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to load reviews' });
  }
});

// POST /api/reviews - create a new review (public - anyone can post)
router.post('/', async (req, res) => {
  try {
    const { productId, authorName, rating, comment } = req.body;

    // Validate
    if (!productId || !authorName || !rating || !comment) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    // Verify the product exists
    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Create review
    const review = await Review.create({
      productId,
      authorName: authorName.trim(),
      rating,
      comment: comment.trim()
    });

    // Update the product's average rating
    await recalculateProductRating(productId);

    res.status(201).json(review);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create review' });
  }
});

// DELETE /api/reviews/:id - delete a review (admin only)
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const review = await Review.findByPk(req.params.id);
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }

    const productId = review.productId;
    await review.destroy();

    // Update product rating after deletion
    await recalculateProductRating(productId);

    res.status(204).send();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete review' });
  }
});

export default router;