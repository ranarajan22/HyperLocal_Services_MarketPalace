// backend/routes/serviceRoutes.js
const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload'); // multer middleware (single image -> req.file)
const serviceController = require('../controllers/serviceController');
const auth = require('../middleware/auth');

// Public endpoints
router.get('/', serviceController.getServices);

// Provider-specific (protected) - MUST be before '/:id' to avoid route collision
router.get('/provider/:providerId', auth, serviceController.getServicesByProvider);

// Single service (public)
router.get('/:id', serviceController.getServiceById);

// Create service (provider only)
router.post('/', auth, upload.single('image'), serviceController.createService);

// Update & delete (provider only)
router.put('/:id', auth, upload.single('image'), serviceController.updateService);
router.delete('/:id', auth, serviceController.deleteService);

module.exports = router;
