import { Category } from '../models/Category.js';

const defaultCategories = [
  { name: 'Clothing', slug: 'clothing' },
  { name: 'Electronics', slug: 'electronics' },
  { name: 'Home & Kitchen', slug: 'home-kitchen' },
  { name: 'Sports & Outdoors', slug: 'sports-outdoors' },
  { name: 'Beauty & Personal Care', slug: 'beauty-personal-care' },
  { name: 'Toys & Games', slug: 'toys-games' },
  { name: 'Books', slug: 'books' }
];

export async function seedDefaultCategories() {
  const count = await Category.count();
  if (count > 0) {
    console.log('✓ Categories already exist, skipping seed');
    return;
  }

  await Category.bulkCreate(defaultCategories);
  console.log(`✓ ${defaultCategories.length} default categories created`);
}