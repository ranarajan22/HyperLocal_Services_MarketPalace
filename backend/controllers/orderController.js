const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const crypto = require('crypto');
const Order = require('../models/Order');


exports.createPaymentIntent = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const { items } = req.body;
    if (!items || !items.length) return res.status(400).json({ message: 'No items' });

    // Validate and map items - ensure serviceId is a valid ObjectId string
    const validatedItems = items.map((item, idx) => {
      const serviceId = String(item.serviceId).trim();
      // Validate that it looks like a MongoDB ObjectId (24 hex chars) or allow any string for now
      // You can add stricter validation here if needed
      if (!serviceId) {
        throw new Error(`Item ${idx}: serviceId is required`);
      }
      if (isNaN(Number(item.quantity)) || Number(item.quantity) < 1) {
        throw new Error(`Item ${idx}: quantity must be a positive number`);
      }
      if (isNaN(Number(item.price)) || Number(item.price) < 0) {
        throw new Error(`Item ${idx}: price must be a non-negative number`);
      }
      return {
        service: serviceId,
        quantity: Number(item.quantity),
        price: Number(item.price),
        providerId: item.providerId // Capture provider ID if sent from frontend
      };
    });

    // Get provider ID from first item
    const serviceProviderId = validatedItems[0]?.providerId;
    
    // STRICT: All items in a single order must be from the SAME provider
    if (serviceProviderId) {
      const allSameProvider = validatedItems.every(item => String(item.providerId) === String(serviceProviderId));
      if (!allSameProvider) {
        return res.status(400).json({ message: 'All items in an order must be from the same service provider. Please create separate orders for different providers.' });
      }
    }

    // Calculate subtotal, tax, and service fee (matching frontend)
    const subtotal = validatedItems.reduce((s, i) => s + (i.price * i.quantity), 0);
    const taxRate = 0.18;
    const tax = Math.round(subtotal * taxRate);
    const serviceFee = Math.round(subtotal * 0.03);
    const total = subtotal + tax + serviceFee;

    // create a stable cart hash so retries for the same cart reuse the pending order
    const cartHash = crypto.createHash('sha256').update(JSON.stringify(validatedItems)).digest('hex');

    // If there's an existing pending order for this user + cart, reuse it
    const existing = await Order.findOne({ user: req.user._id, cartHash, paymentStatus: 'pending' });
    if (existing) {
      // If existing order doesn't have a clientSecret (older orders), try to retrieve it from Stripe
      if (!existing.clientSecret && existing.paymentIntentId) {
        try {
          const piExisting = await stripe.paymentIntents.retrieve(existing.paymentIntentId);
          if (piExisting && piExisting.client_secret) {
            existing.clientSecret = piExisting.client_secret;
            await existing.save();
            return res.status(200).json({ clientSecret: existing.clientSecret, orderId: existing._id });
          }
        } catch (e) {
          console.error('Failed to retrieve paymentIntent for existing order', e.message || e);
          // fall through and return what we have (null clientSecret)
        }
      }
      return res.status(200).json({ clientSecret: existing.clientSecret || null, orderId: existing._id });
    }

    // Use an idempotency key for the PaymentIntent so parallel requests return the same PI
    const idempotencyKey = `pi_${String(req.user._id)}_${cartHash}`;
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(total * 100),
      currency: process.env.STRIPE_CURRENCY || 'inr',
      metadata: { userId: String(req.user._id) }
    }, { idempotencyKey });

    // Try to create the Order. If a duplicate pending order was inserted concurrently (race),
    // the unique partial index will cause a duplicate key error; handle it by returning the existing order.
    try {
      // Get service name from first item (all from same provider)
      const serviceName = req.body.serviceName || (validatedItems[0]?.serviceName || 'Service');
      const userAddress = req.body.userAddress || 'Delivery Address';

      const order = await Order.create({
        user: req.user._id,
        items: validatedItems.map(v => ({ service: v.service, quantity: v.quantity, price: v.price })),
        serviceName: serviceName, // Store denormalized service name
        userAddress: userAddress, // Store denormalized user address
        total,
        paymentIntentId: paymentIntent.id,
        clientSecret: paymentIntent.client_secret,
        cartHash,
        paymentStatus: 'pending',
        serviceProviderId: serviceProviderId || undefined // Set provider ID if provided (order is "for" this provider)
      });

      console.log(`Order created: ${order._id} for provider: ${serviceProviderId || 'unassigned'}, service: ${serviceName}`);

      return res.status(201).json({
        clientSecret: paymentIntent.client_secret,
        orderId: order._id
      });
    } catch (createErr) {
      // E11000 duplicate key error - fetch the existing pending order and return it
      if (createErr && createErr.code === 11000) {
        const existingOrder = await Order.findOne({ user: req.user._id, cartHash, paymentStatus: 'pending' });
        if (existingOrder) {
          return res.status(200).json({ clientSecret: existingOrder.clientSecret || paymentIntent.client_secret, orderId: existingOrder._id });
        }
      }
      throw createErr;
    }
  } catch (err) {
    console.error('createPaymentIntent err', err);
    return res.status(400).json({ message: err.message || 'Failed to create payment intent' });
  }
};


exports.webhookHandler = async (req, res) => {
  // Stripe sends webhook signatures which must be verified using the raw body
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  let event;

  try {
    if (webhookSecret) {
      // req.body is a raw Buffer because route used express.raw
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } else {
      // If webhook secret is not configured (development), try to parse the JSON body
      event = JSON.parse(req.body.toString());
    }
  } catch (err) {
    console.error('⚠️  Webhook signature verification failed.', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const pi = event.data.object;
        console.log('PaymentIntent was successful:', pi.id);
        const order = await Order.findOne({ paymentIntentId: pi.id });
        if (order) {
          order.paymentStatus = 'succeeded';
          order.failureReason = undefined;
          await order.save();
        }
        break;
      }

      case 'payment_intent.payment_failed': {
        const pi = event.data.object;
        console.log('PaymentIntent failed:', pi.id);
        const order = await Order.findOne({ paymentIntentId: pi.id });
        if (order) {
          order.paymentStatus = 'failed';
          // capture human friendly message if available
          try {
            order.failureReason = pi.last_payment_error?.message || pi.last_payment_error?.type || 'Payment failed';
          } catch (e) {
            order.failureReason = 'Payment failed';
          }
          await order.save();
        }
        break;
      }

      default:
        // Unexpected event type
        console.log('Unhandled webhook event type:', event.type);
    }

    // Return a response to acknowledge receipt of the event
    res.json({ received: true });
  } catch (err) {
    console.error('Error handling webhook event', err);
    res.status(500).json({ message: 'Webhook handling error' });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) return res.status(400).json({ message: 'Order ID required' });

    const order = await Order.findById(id).populate('user', 'name email');
    if (!order) return res.status(404).json({ message: 'Order not found' });

    return res.json(order);
  } catch (err) {
    console.error('getOrderById err', err);
    return res.status(500).json({ message: 'Failed to fetch order' });
  }
};

exports.getOrdersForUser = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const userId = req.user._id;

    // First fetch orders from DB with populated service provider
    let orders = await Order.find({ user: userId })
      .populate('serviceProviderId', 'name')
      .sort({ createdAt: -1 });

    // For orders still marked as 'pending', try a best-effort refresh from Stripe
    const pending = orders.filter((o) => o.paymentStatus === 'pending' && o.paymentIntentId);
    if (pending.length > 0) {
      for (const ord of pending) {
        try {
          const pi = await stripe.paymentIntents.retrieve(ord.paymentIntentId);
          if (pi && pi.status) {
            let mapped = ord.paymentStatus;
            if (pi.status === 'succeeded') mapped = 'succeeded';
            else if (pi.status === 'requires_payment_method' || pi.status === 'canceled' || pi.status === 'requires_capture') mapped = 'failed';
            else mapped = 'pending';

            if (mapped !== ord.paymentStatus) {
              ord.paymentStatus = mapped;
              await ord.save();
            }
          }
        } catch (e) {
          // ignore retrieval errors but log for debugging
          console.error('stripe.retrieve failed for', ord.paymentIntentId, e.message || e);
        }
      }

      // re-fetch after potential updates
      orders = await Order.find({ user: userId })
        .populate('serviceProviderId', 'name')
        .sort({ createdAt: -1 });
    }

    return res.json({ orders, providerId: String(req.user._id), count: orders.length });
  } catch (err) {
    console.error('getOrdersForUser err', err);
    return res.status(500).json({ message: 'Failed to fetch orders' });
  }
};

exports.getPendingOrders = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    // Return ONLY orders with 'pending' status that have NO serviceProviderId yet
    // (i.e., orders not yet assigned to any provider)
    // Once an order is assigned to a provider, it moves to "accepted" status and appears in getReceivedOrders
    const orders = await Order.find({ 
      orderStatus: 'pending',
      serviceProviderId: { $exists: false } // Only unassigned orders
    })
      .populate('user', 'name email phone')
      .populate('serviceProviderId', 'name')
      .sort({ createdAt: -1 });

    console.log(`getPendingOrders: Found ${orders.length} available orders for provider ${String(req.user._id)}`);

    return res.json({ orders });
  } catch (err) {
    console.error('getPendingOrders err', err);
    return res.status(500).json({ message: 'Failed to fetch pending orders' });
  }
};

exports.acceptOrder = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    
    const { orderId } = req.params;
    const { estimatedArrival } = req.body;

    if (!estimatedArrival) {
      return res.status(400).json({ message: 'Estimated arrival time is required' });
    }

    // STRICT: Only allow accepting orders that are truly pending and NOT assigned to anyone yet
    const order = await Order.findOne({
      _id: orderId,
      orderStatus: 'pending',
      $or: [
        { serviceProviderId: { $exists: false } }, // No provider assigned
        { serviceProviderId: null }                  // Explicitly null
      ]
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found or already assigned to another provider' });
    }

    // Assign order to this provider
    const updated = await Order.findByIdAndUpdate(
      orderId,
      {
        orderStatus: 'accepted',
        serviceProviderId: req.user._id,
        estimatedArrival: new Date(estimatedArrival),
        acceptedAt: new Date()
      },
      { new: true }
    ).populate('user', 'name email phone').populate('serviceProviderId', 'name');

    return res.json({ message: 'Order accepted', order: updated });
  } catch (err) {
    console.error('acceptOrder err', err);
    return res.status(500).json({ message: 'Failed to accept order' });
  }
};

exports.rejectOrder = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    
    const { orderId } = req.params;

    // STRICT: Can only reject pending orders not yet assigned, or orders assigned to you
    const order = await Order.findOne({
      _id: orderId,
      $or: [
        { orderStatus: 'pending', serviceProviderId: { $exists: false } }, // Unassigned pending
        { orderStatus: 'pending', serviceProviderId: null },                // Explicitly null
        { serviceProviderId: req.user._id }                               // Assigned to this provider
      ]
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found or cannot be rejected by you' });
    }

    order.orderStatus = 'rejected';
    await order.save();

    console.log(`Provider ${String(req.user._id)} rejected order ${orderId}`);

    return res.json({ message: 'Order rejected', order });
  } catch (err) {
    console.error('rejectOrder err', err);
    return res.status(500).json({ message: 'Failed to reject order' });
  }
};

exports.getReceivedOrders = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    // STRICT: Only return orders EXPLICITLY assigned to this provider with 'accepted' status
    // Provider can only see their own orders, not others' orders
    console.log(`getReceivedOrders: Fetching orders for provider ${String(req.user._id)}`);

    const orders = await Order.find({
      serviceProviderId: req.user._id, // Must match current provider EXACTLY
      orderStatus: 'accepted'
    })
      .populate('user', 'name email phone')
      .populate('serviceProviderId', 'name')
      .sort({ createdAt: -1 });

    console.log(`Found ${orders.length} accepted orders assigned to provider ${String(req.user._id)}`);

    return res.json({ orders });
  } catch (err) {
    console.error('getReceivedOrders err', err);
    return res.status(500).json({ message: 'Failed to fetch received orders' });
  }
};

exports.completeOrder = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const { orderId } = req.params;

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // STRICT: Only the provider explicitly assigned to this order can complete it
    if (!order.serviceProviderId || String(order.serviceProviderId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'This order is not assigned to you. You cannot complete it.' });
    }

    order.orderStatus = 'completed';
    await order.save();

    console.log(`Provider ${String(req.user._id)} marked order ${orderId} as completed`);

    return res.json({ message: 'Order marked completed', order });
  } catch (err) {
    console.error('completeOrder err', err);
    return res.status(500).json({ message: 'Failed to complete order' });
  }
};