import express from 'express';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Helper to create a URL-friendly slug from a name
// "Home & Kitchen" → "home-kitchen"
function makeSlug(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '') // remove special chars
    .replace(/\s+/g, '-')          // spaces → dashes
    .replace(/-+/g, '-');          // multiple dashes → one
}

// GET /api/categories - list all categories with product counts
router.get('/', async (req, res) => {
  try {
    const categories = await Category.findAll({ order: [['name', 'ASC']] });

    // Add product count to each category
    const withCounts = await Promise.all(
      categories.map(async (cat) => {
        const productCount = await Product.count({
          where: { categoryId: cat.id }
        });
        return {
          ...cat.toJSON(),
          productCount
        };
      })
    );

    res.json(withCounts);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to load categories' });
  }
});

// GET /api/categories/:id - get one category
router.get('/:id', async (req, res) => {
  const category = await Category.findByPk(req.params.id);
  if (!category) {
    return res.status(404).json({ error: 'Category not found' });
  }
  res.json(category);
});

// POST /api/categories - create category (admin only)
router.post('/', requireAuth, async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const slug = makeSlug(name);

    // Check if already exists
    const existing = await Category.findOne({ where: { slug } });
    if (existing) {
      return res.status(400).json({ error: 'Category already exists' });
    }

    const category = await Category.create({ name: name.trim(), slug });
    res.status(201).json(category);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

// PUT /api/categories/:id - update category (admin only)
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { name } = req.body;
    const category = await Category.findByPk(req.params.id);

    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    if (name) {
      category.name = name.trim();
      category.slug = makeSlug(name);
    }

    await category.save();
    res.json(category);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update category' });
  }
});

// DELETE /api/categories/:id - delete category (admin only)
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    // Set categoryId to null for all products in this category
    // (don't delete the products!)
    await Product.update(
      { categoryId: null },
      { where: { categoryId: category.id } }
    );

    await category.destroy();
    res.status(204).send();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

export default router;