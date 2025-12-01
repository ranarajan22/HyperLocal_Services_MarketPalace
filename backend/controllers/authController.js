// backend/controllers/authController.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'changeme';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function safeUserForClient(userDoc) {
  if (!userDoc) return null;
  const { _id, name, email, role, profilePhoto, aadhaarFile, expertise, experience, verified } = userDoc;
  return { _id, name, email, role, profilePhoto, aadhaarFile, expertise, experience, verified };
}

exports.register = async (req, res) => {
  try {
    // For multipart/form-data multer places fields on req.body and files on req.files
    const body = req.body || {};

    const name = (body.name || '').trim();
    const emailRaw = (body.email || '').trim();
    const email = emailRaw.toLowerCase();
    const password = body.password;
    const role = (body.role || 'user').trim();
    const phone = body.phone?.trim();
    const expertise = body.expertise?.trim();
    const experience = body.experience ? Number(body.experience) : undefined;

    // basic validations
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // check duplicate
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: 'Email already registered' });

    // hash password
    const hashed = await bcrypt.hash(password, 10);

    const userObj = {
      name,
      email,
      password: hashed,
      role
    };

    if (phone) userObj.phone = phone;

    if (role === 'professional') {
      if (expertise) userObj.expertise = expertise;
      if (typeof experience !== 'undefined' && !Number.isNaN(experience)) userObj.experience = experience;

      // files from multer: req.files.profilePhoto, req.files.aadhaarFile
      if (req.files) {
        const pf = req.files.profilePhoto && req.files.profilePhoto[0];
        const af = req.files.aadhaarFile && req.files.aadhaarFile[0];

        if (pf && pf.filename) userObj.profilePhoto = `/uploads/${pf.filename}`;
        if (af && af.filename) userObj.aadhaarFile = `/uploads/${af.filename}`;
      }
    }

    const user = await User.create(userObj);

    const token = signToken(user);
    return res.status(201).json({
      token,
      user: safeUserForClient(user)
    });
  } catch (err) {
    console.error('register err', err);

    // Duplicate key (email) from MongoDB
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    // multer file type error (if thrown from upload middleware)
    if (err.message && /invalid file type/i.test(err.message)) {
      return res.status(400).json({ message: 'Invalid file type uploaded' });
    }

    return res.status(500).json({ message: err.message || 'Registration failed' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email: emailRaw, password, role } = req.body || {};
    const email = (emailRaw || '').toLowerCase().trim();

    if (!email || !password) return res.status(400).json({ message: 'Email and password required' });

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ message: 'Invalid credentials' });

    // Optional: enforce role match (if provided)
    if (role && role !== user.role) {
      return res.status(403).json({ message: `Account is ${user.role}, not ${role}` });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: safeUserForClient(user)
    });
  } catch (err) {
    console.error('login err', err);
    return res.status(500).json({ message: 'Login failed' });
  }
};
