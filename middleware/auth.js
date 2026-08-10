import jwt from 'jsonwebtoken';

// Secret key used to sign tokens - in production, use environment variables
export const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

// Middleware function to protect routes
export function requireAuth(req, res, next) {
  // Get the "Authorization" header from the request
  const authHeader = req.headers.authorization;

  // Check if header exists and starts with "Bearer "
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  // Extract just the token part (remove "Bearer ")
  const token = authHeader.split(' ')[1];

  try {
    // Verify the token - throws error if invalid or expired
    const decoded = jwt.verify(token, JWT_SECRET);
    // Attach admin info to request so route handlers can access it
    req.admin = decoded;
    // Continue to the next middleware or route handler
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}