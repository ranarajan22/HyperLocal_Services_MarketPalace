import React, { useEffect, useState } from 'react';
import Navbar from '../components/Layout/Navbar';
import Footer from '../components/Layout/Footer';
import API from '../api/api';
import formatPrice from '../utils/formatPrice';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function OrderHistory() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [, cartDispatch] = useCart();
  const [successMessage, setSuccessMessage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user) return;
    async function fetchOrders() {
      try {
        setLoading(true);
        const res = await API.get('/api/payments/my');
        setOrders(res.data.orders || []);
        setLoading(false);
        // If Stripe redirected back with an orderId query param, clear the cart and show success
        try {
          const params = new URLSearchParams(window.location.search);
          const redirectedOrderId = params.get('orderId');
          if (redirectedOrderId && typeof cartDispatch === 'function') {
            cartDispatch({ type: 'CLEAR' });
            setSuccessMessage(`Payment successful — order ${redirectedOrderId} created.`);
            // Remove query param from URL so message doesn't persist on refresh
            try {
              const url = new URL(window.location.href);
              url.searchParams.delete('orderId');
              window.history.replaceState({}, '', url.toString());
            } catch (e) {
              // ignore
            }
          }
        } catch (e) {
          // ignore
        }
      } catch (err) {
        console.error('Failed to fetch orders', err);
        setError(err.response?.data?.message || 'Failed to load orders');
        setLoading(false);
      }
    }
    fetchOrders();
  }, [user, cartDispatch]);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-10">
        <h1 className="text-3xl font-bold mb-6">Order History</h1>

        {successMessage && (
          <div className="mb-4 p-4 bg-green-100 border border-green-300 text-green-800 rounded">
            {successMessage}
          </div>
        )}

        {loading ? (
          <div className="p-6 bg-white rounded shadow">Loading orders...</div>
        ) : error ? (
          <div className="p-6 bg-red-100 rounded">{error}</div>
        ) : orders.length === 0 ? (
          <div className="p-6 bg-white rounded shadow">You have no orders yet.</div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order._id} className="bg-white rounded shadow p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="text-sm text-gray-600">Order ID</div>
                    <div className="font-mono text-sm">{order._id}</div>
                    <div className="text-sm text-gray-500">{new Date(order.createdAt).toLocaleString()}</div>
                  </div>

                  <div className="text-right">
                    <div className="text-sm text-gray-600">Payment Status</div>
                    <div className={`font-semibold ${order.paymentStatus === 'succeeded' ? 'text-green-600' : order.paymentStatus === 'failed' ? 'text-red-600' : 'text-yellow-600'}`}>
                      {order.paymentStatus}
                    </div>
                    {order.failureReason && (
                      <div className="text-sm text-red-600 mt-1">{order.failureReason}</div>
                    )}
                    <div className="text-sm text-gray-500 mt-2">Total: {formatPrice(order.total)}</div>
                  </div>
                </div>

                {/* Order Status Section */}
                {order.paymentStatus === 'succeeded' && (
                  <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 p-3 bg-blue-50 rounded">
                    <div>
                      <div className="text-sm font-medium text-gray-700">Order Status</div>
                      <div className={`font-semibold text-lg ${
                        order.orderStatus === 'accepted' ? 'text-green-600' :
                        order.orderStatus === 'rejected' ? 'text-red-600' :
                        order.orderStatus === 'completed' ? 'text-green-600' :
                        'text-yellow-600'
                      }`}>
                        {order.orderStatus || 'pending'}
                      </div>
                    </div>
                    
                    {order.orderStatus === 'accepted' && order.serviceProviderId && (
                      <div>
                        <div className="text-sm font-medium text-gray-700">Service Provider</div>
                        <div className="font-semibold text-lg text-indigo-600">
                          {order.serviceProviderId?.name || 'Assigned'}
                        </div>
                        {order.estimatedArrival && (
                          <div className="text-sm text-gray-600 mt-1">
                            ETA: {new Date(order.estimatedArrival).toLocaleString()}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    {order.items && order.items.length > 0 ? (
                      order.items.map((it, idx) => (
                        <div key={idx} className="flex items-center gap-4 border-b py-3">
                          <div className="flex-1">
                            <div className="font-semibold">{it.service?.title || it.service || 'Service'}</div>
                            <div className="text-sm text-gray-600">Qty: {it.quantity} • Price: {formatPrice(it.price)}</div>
                          </div>
                          <div className="font-semibold">{formatPrice((it.price || 0) * (it.quantity || 1))}</div>
                        </div>
                      ))
                    ) : (
                      <div className="text-sm text-gray-600">No items</div>
                    )}
                  </div>

                  <div>
                    <div className="text-sm text-gray-600 mb-2">Payment Intent</div>
                    <div className="font-mono text-xs break-all">{order.paymentIntentId}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
