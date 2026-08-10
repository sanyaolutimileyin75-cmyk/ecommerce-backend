import express from 'express';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Helper: attach category info to a product
async function attachCategory(product) {
  const json = product.toJSON ? product.toJSON() : product;
  if (!json.categoryId) {
    return { ...json, category: null };
  }
  const category = await Category.findByPk(json.categoryId);
  return { ...json, category };
}

// 1️⃣ GET all products (with optional search + category filter)
router.get('/', async (req, res) => {
  try {
    const { search, categoryId } = req.query;

    // Build filter for database query
    const where = {};
    if (categoryId) {
      where.categoryId = categoryId;
    }

    let products = await Product.findAll({ where });

    // Apply search filter (in memory, same as before)
    if (search) {
      const lowerCaseSearch = search.toLowerCase();
      products = products.filter(product => {
        const nameMatch = product.name.toLowerCase().includes(lowerCaseSearch);
        const keywordsMatch = product.keywords.some(keyword =>
          keyword.toLowerCase().includes(lowerCaseSearch)
        );
        return nameMatch || keywordsMatch;
      });
    }

    // Attach category info to each product
    const withCategories = await Promise.all(products.map(attachCategory));

    res.json(withCategories);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to load products' });
  }
});

// 2️⃣ GET a single product by ID
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const product = await Product.findByPk(id);

  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const withCategory = await attachCategory(product);
  res.json(withCategory);
});

// 3️⃣ POST - Create a new product (admin only)
router.post('/', requireAuth, async (req, res) => {
  try {
    const { image, name, rating, priceCents, keywords, categoryId } = req.body;

    // Validate required fields
    if (!image || !name || !rating || !priceCents || !keywords) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (typeof priceCents !== 'number' || priceCents < 0) {
      return res.status(400).json({ error: 'Price must be a positive number' });
    }

    if (!Array.isArray(keywords) || keywords.length === 0) {
      return res.status(400).json({ error: 'Keywords must be a non-empty array' });
    }

    // Verify the category exists (if provided)
    if (categoryId) {
      const category = await Category.findByPk(categoryId);
      if (!category) {
        return res.status(400).json({ error: 'Invalid category' });
      }
    }

    const product = await Product.create({
      image,
      name,
      rating,
      priceCents,
      keywords,
      categoryId: categoryId || null
    });

    const withCategory = await attachCategory(product);
    res.status(201).json(withCategory);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// 4️⃣ PUT - Update a product by ID (admin only)
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { image, name, rating, priceCents, keywords, categoryId } = req.body;

    const product = await Product.findByPk(id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Update only fields that are provided
    if (image !== undefined) product.image = image;
    if (name !== undefined) product.name = name;
    if (rating !== undefined) product.rating = rating;

    if (priceCents !== undefined) {
      if (typeof priceCents !== 'number' || priceCents < 0) {
        return res.status(400).json({ error: 'Price must be a positive number' });
      }
      product.priceCents = priceCents;
    }

    if (keywords !== undefined) {
      if (!Array.isArray(keywords) || keywords.length === 0) {
        return res.status(400).json({ error: 'Keywords must be a non-empty array' });
      }
      product.keywords = keywords;
    }

    // Category can be set, changed, or cleared (null)
    if (categoryId !== undefined) {
      if (categoryId) {
        const category = await Category.findByPk(categoryId);
        if (!category) {
          return res.status(400).json({ error: 'Invalid category' });
        }
      }
      product.categoryId = categoryId || null;
    }

    await product.save();
    const withCategory = await attachCategory(product);
    res.json(withCategory);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// 5️⃣ DELETE - Delete a product by ID (admin only)
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findByPk(id);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    await product.destroy();
    res.status(204).send();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

export default router;