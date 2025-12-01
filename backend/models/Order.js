const mongoose = require('mongoose');
const OrderSchema = new mongoose.Schema({
	user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
	items: [{ service: { type: mongoose.Schema.Types.Mixed, required: true }, quantity: Number, price: Number }],
	serviceName: String, // Denormalized: name of primary service for quick display
	userAddress: String, // Denormalized: delivery/service address from user
	total: Number,
	paymentIntentId: String,
	clientSecret: String,
	cartHash: { type: String, index: true },
	failureReason: String,
	paymentStatus: { type: String, enum: ['pending','succeeded','failed'], default: 'pending' },
	orderStatus: { type: String, enum: ['pending','accepted','rejected','completed','cancelled'], default: 'pending' },
	serviceProviderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
	estimatedArrival: Date,
	acceptedAt: Date
}, { timestamps: true });

// Prevent multiple pending orders for the same user+cartHash (atomic uniqueness)
OrderSchema.index({ user: 1, cartHash: 1 }, { unique: true, partialFilterExpression: { paymentStatus: 'pending' } });
module.exports = mongoose.model('Order', OrderSchema);