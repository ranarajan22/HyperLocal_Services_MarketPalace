// backend/routes/auth.js
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const upload = require('../middleware/upload');

// For professional registration we accept two file fields: profilePhoto and aadhaarFile
// Use upload.fields to accept multiple named fields
router.post('/register', (req, res, next) => {
  // check if incoming request is multipart, if so route to multer middleware
  // We'll let multer handle; but easier to always attempt fields
  next();
}, upload.fields([
  { name: 'profilePhoto', maxCount: 1 },
  { name: 'aadhaarFile', maxCount: 1 }
]), authController.register);

// login (JSON)
router.post('/login', authController.login);

module.exports = router;
