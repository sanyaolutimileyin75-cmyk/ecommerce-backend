import bcrypt from 'bcryptjs';
import { Admin } from '../models/Admin.js';

export async function seedDefaultAdmin() {
  // Check if any admin already exists
  const count = await Admin.count();
  if (count > 0) {
    console.log('✓ Admin already exists, skipping seed');
    return;
  }

  // Hash the password ("admin123" -> long random-looking string)
  // The "10" is the salt rounds - higher = more secure but slower
  const passwordHash = await bcrypt.hash('admin123', 10);

  // Create the default admin
  await Admin.create({
    username: 'admin',
    passwordHash
  });

  console.log('✓ Default admin created — username: admin, password: admin123');
}