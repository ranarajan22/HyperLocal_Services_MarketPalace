// backend/models/User.js
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user','professional','admin'], default: 'user' },

  // professional-specific
  phone: { type: String },
  expertise: { type: String },
  experience: { type: Number },
  profilePhoto: { type: String }, // store path or URL
  aadhaarFile: { type: String },  // path or URL
  verified: { type: Boolean, default: false },

  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);
