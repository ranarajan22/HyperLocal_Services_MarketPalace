// src/pages/OrderConfirmation.jsx
import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import API from '../api/api';
import Navbar from '../components/Layout/Navbar';
import Footer from '../components/Layout/Footer';
import formatPrice from '../utils/formatPrice';

export default function OrderConfirmation() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const orderId = searchParams.get('orderId');

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!orderId) {
      setError('No order found');
      setLoading(false);
      return;
    }

    async function fetchOrder() {
      try {
        setLoading(true);
        const res = await API.get(`/api/payments/orders/${orderId}`);
        setOrder(res.data);
        setLoading(false);
      } catch (err) {
        console.error('Failed to fetch order:', err);
        setError(err.response?.data?.message || 'Failed to load order details');
        setLoading(false);
      }
    }

    fetchOrder();
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar />
        <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-10">
          <div className="text-center">Loading order details...</div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar />
        <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-10">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <h2 className="text-2xl font-semibold text-red-600 mb-4">Order Error</h2>
            <p className="text-gray-600 mb-6">{error || 'Order not found'}</p>
            <button
              onClick={() => navigate('/services')}
              className="px-6 py-2 bg-purple-700 text-white rounded"
            >
              Back to Services
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const isSuccessful = order.paymentStatus === 'succeeded';

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-10">
        <div className="bg-white rounded-lg shadow p-8">
          {isSuccessful ? (
            <>
              <div className="text-center mb-8">
                <div className="flex justify-center mb-4">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                    <svg
                      className="w-8 h-8 text-green-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                </div>
                <h1 className="text-3xl font-bold text-green-600 mb-2">Payment Successful!</h1>
                <p className="text-gray-600 text-lg">Thank you for your purchase</p>
              </div>

              <div className="border-t pt-6 mb-6">
                <h2 className="text-xl font-semibold mb-4">Order Details</h2>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Order ID</p>
                    <p className="font-mono text-sm">{order._id}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Payment Status</p>
                    <p className="font-semibold text-green-600">{order.paymentStatus}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Order Date</p>
                    <p>{new Date(order.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Total Amount</p>
                    <p className="font-semibold text-lg">{formatPrice(order.total)}</p>
                  </div>
                </div>
              </div>

              <div className="border-t pt-6 mb-6">
                <h2 className="text-xl font-semibold mb-4">Items Ordered</h2>
                <div className="space-y-3">
                  {order.items?.map((item, idx) => (
                    <div key={idx} className="flex justify-between border-b pb-3 last:border-b-0">
                      <div>
                        <p className="font-semibold">{item.service}</p>
                        <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
                      </div>
                      <p className="font-semibold">{formatPrice(item.price * item.quantity)}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-blue-50 p-4 rounded mb-6 border border-blue-200">
                <p className="text-blue-900">
                  ✓ A confirmation email has been sent to your registered email address.
                </p>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => navigate('/services')}
                  className="flex-1 px-6 py-3 bg-purple-700 text-white rounded font-semibold hover:bg-purple-800"
                >
                  Continue Shopping
                </button>
                <button
                  onClick={() => navigate('/')}
                  className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded font-semibold hover:bg-gray-300"
                >
                  Back to Home
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="text-center mb-8">
                <div className="flex justify-center mb-4">
                  <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center">
                    <svg
                      className="w-8 h-8 text-yellow-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4m0 4v.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                </div>
                <h1 className="text-3xl font-bold text-yellow-600 mb-2">Payment Pending</h1>
                <p className="text-gray-600 text-lg">Your order is being processed</p>
              </div>

              <div className="border-t pt-6 mb-6">
                <h2 className="text-xl font-semibold mb-4">Order Details</h2>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Order ID</p>
                    <p className="font-mono text-sm">{order._id}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Payment Status</p>
                    <p className="font-semibold text-yellow-600 uppercase">{order.paymentStatus}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Total Amount</p>
                    <p className="font-semibold text-lg">{formatPrice(order.total)}</p>
                  </div>
                </div>
              </div>

              <div className="bg-yellow-50 p-4 rounded mb-6 border border-yellow-200">
                <p className="text-yellow-900">
                  Your payment is being processed. You will receive a confirmation email once the payment is complete.
                </p>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => navigate('/services')}
                  className="flex-1 px-6 py-3 bg-purple-700 text-white rounded font-semibold hover:bg-purple-800"
                >
                  Continue Shopping
                </button>
                <button
                  onClick={() => navigate('/')}
                  className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded font-semibold hover:bg-gray-300"
                >
                  Back to Home
                </button>
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
