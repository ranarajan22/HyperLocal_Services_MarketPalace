// backend/middleware/auth.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'changeme';

module.exports = async function (req, res, next) {
  try {
    // Accept header "Authorization: Bearer <token>" or raw token or cookie token
    const authHeader = req.headers.authorization || req.headers.Authorization || req.cookies?.token;
    if (!authHeader) return res.status(401).json({ message: 'No token provided' });

    const token = typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
      ? authHeader.split(' ')[1]
      : authHeader;

    if (!token) return res.status(401).json({ message: 'Invalid token' });

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return res.status(401).json({ message: 'Token invalid or expired' });
    }

    // Load user (without password) and attach to req
    const user = await User.findById(decoded.id).select('-password');
    if (!user) return res.status(401).json({ message: 'User not found' });

    req.user = user;
    next();
  } catch (err) {
    console.error('auth middleware error', err);
    return res.status(500).json({ message: 'Auth middleware error' });
  }
};
