const express = require('express');
const router = express.Router();
const orderCtrl = require('../controllers/orderController');
const auth = require('../middleware/auth');
router.post('/create-payment-intent', auth, orderCtrl.createPaymentIntent);
router.get('/orders/:id', orderCtrl.getOrderById);
router.get('/my', auth, orderCtrl.getOrdersForUser);
router.get('/pending-orders', auth, orderCtrl.getPendingOrders);
router.put('/:orderId/accept', auth, orderCtrl.acceptOrder);
router.put('/:orderId/reject', auth, orderCtrl.rejectOrder);
router.get('/received', auth, orderCtrl.getReceivedOrders);
router.put('/:orderId/complete', auth, orderCtrl.completeOrder);
// note: webhook should be added with raw body parser and signature verification
module.exports = router;