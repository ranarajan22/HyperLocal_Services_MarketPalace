const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload'); // <-- multer config
const { register, login } = require('../controllers/authController');

/**
 * Professional Registration (multipart/form-data)
 * Fields:
 * - role
 * - name
 * - email
 * - password
 * - phone
 * - expertise
 * - experience
 * Files:
 * - profilePhoto (image)
 * - aadhaarFile (image/pdf)
 */
router.post(
  "/register",
  upload.fields([
    { name: "profilePhoto", maxCount: 1 },
    { name: "aadhaarFile", maxCount: 1 }
  ]),
  register
);

// Login (normal JSON)
router.post("/login", login);

module.exports = router;
