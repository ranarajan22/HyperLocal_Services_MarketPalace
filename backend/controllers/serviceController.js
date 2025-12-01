// backend/controllers/serviceController.js
const Service = require('../models/Service');
const fs = require('fs');
const path = require('path');

// Helper: build absolute path for uploaded file saved as "/uploads/filename.ext"
function absoluteUploadPath(relativeUrl) {
  if (!relativeUrl) return null;
  // relativeUrl expected like "/uploads/xxx.jpg"
  return path.join(__dirname, '..', relativeUrl);
}

// GET /api/services - public list (optional filters)
exports.getServices = async (req, res) => {
  try {
    // optionally implement filters, pagination here
    const services = await Service.find()
      .sort({ createdAt: -1 })
      .populate('provider', 'name email profilePhoto') // populate provider basic info
      .lean();
    return res.json(services);
  } catch (err) {
    console.error('getServices err', err);
    return res.status(500).json({ message: 'Failed to fetch services' });
  }
};

// GET /api/services/:id
exports.getServiceById = async (req, res) => {
  try {
    const s = await Service.findById(req.params.id).populate('provider', 'name email profilePhoto').lean();
    if (!s) return res.status(404).json({ message: 'Service not found' });
    return res.json(s);
  } catch (err) {
    console.error('getServiceById err', err);
    return res.status(500).json({ message: 'Failed to fetch service' });
  }
};

// GET /api/services/provider/:providerId
exports.getServicesByProvider = async (req, res) => {
  try {
    const providerId = req.params.providerId;
    if (!providerId) return res.status(400).json({ message: 'Provider id required' });

    // If route is protected (auth), you can verify req.user here if you want.
    const list = await Service.find({ provider: providerId })
      .sort({ createdAt: -1 })
      .populate('provider', 'name email profilePhoto')
      .lean();
    return res.json(list);
  } catch (err) {
    console.error('getServicesByProvider err', err);
    return res.status(500).json({ message: 'Failed to fetch provider services' });
  }
};

// POST /api/services - create service (protected) - multer should place file on req.file
exports.createService = async (req, res) => {
  try {
    const providerId = req.user && req.user._id ? req.user._id : null;
    if (!providerId) return res.status(401).json({ message: 'Authentication required' });

    const { title, description, price, category } = req.body;

    if (!title || !price) return res.status(400).json({ message: 'Title and price required' });

    const serviceObj = {
      title: title.trim(),
      description: (description || '').trim(),
      price: Number(price) || 0,
      category: (category || 'general').trim(),
      provider: providerId,
      createdAt: new Date()
    };

    if (req.file && req.file.filename) {
      serviceObj.imageUrl = `/uploads/${req.file.filename}`;
    }

    const service = await Service.create(serviceObj);

    // populate provider for immediate frontend use
    const populated = await Service.findById(service._id).populate('provider', 'name email profilePhoto').lean();

    return res.status(201).json(populated);
  } catch (err) {
    console.error('createService err', err);
    return res.status(500).json({ message: 'Failed to create service' });
  }
};

// PUT /api/services/:id - update (protected and only owner)
exports.updateService = async (req, res) => {
  try {
    const id = req.params.id;
    const svc = await Service.findById(id);
    if (!svc) return res.status(404).json({ message: 'Service not found' });

    // only provider (owner) can update
    if (!req.user || String(svc.provider) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to edit this service' });
    }

    const updates = {};
    if (req.body.title) updates.title = req.body.title.trim();
    if (req.body.description) updates.description = req.body.description;
    if (req.body.price) updates.price = Number(req.body.price);
    if (req.body.category) updates.category = req.body.category;

    if (req.file && req.file.filename) {
      // optional: remove old file (only if it lives in uploads)
      if (svc.imageUrl && svc.imageUrl.startsWith('/uploads/')) {
        const oldPath = absoluteUploadPath(svc.imageUrl);
        fs.unlink(oldPath, (e) => {}); // ignore errors
      }
      updates.imageUrl = `/uploads/${req.file.filename}`;
    }

    const updated = await Service.findByIdAndUpdate(id, updates, { new: true }).populate('provider', 'name email profilePhoto').lean();
    return res.json(updated);
  } catch (err) {
    console.error('updateService err', err);
    return res.status(500).json({ message: 'Failed to update service' });
  }
};

// DELETE /api/services/:id - protected and only owner
exports.deleteService = async (req, res) => {
  try {
    const id = req.params.id;
    const svc = await Service.findById(id);
    if (!svc) return res.status(404).json({ message: 'Service not found' });

    if (!req.user || String(svc.provider) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to delete this service' });
    }

    // remove image file if exists and inside uploads folder
    if (svc.imageUrl && svc.imageUrl.startsWith('/uploads/')) {
      const p = absoluteUploadPath(svc.imageUrl);
      fs.unlink(p, (err) => {}); // ignore error
    }

    // Use Mongoose v6+ method: findByIdAndDelete instead of deprecated svc.remove()
    await Service.findByIdAndDelete(id);
    return res.json({ message: 'Service deleted' });
  } catch (err) {
    console.error('deleteService err', err);
    return res.status(500).json({ message: 'Failed to delete service' });
  }
};
