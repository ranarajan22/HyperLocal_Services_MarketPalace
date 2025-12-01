import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Footer from '../components/Layout/Footer';
import API from '../api/api';
import formatPrice from '../utils/formatPrice';
import { useAuth } from '../context/AuthContext';

export default function ProviderReceivedOrders() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [providerId, setProviderId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submittingId, setSubmittingId] = useState(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    // Strict role check - redirect non-professionals immediately
    if (!user) {
      setInitializing(false);
      return;
    }
    
    if (user.role !== "professional") {
      navigate("/", { replace: true });
      return;
    }
    
    setInitializing(false);
    fetchReceived();
  }, [user, navigate]);

  async function fetchReceived() {
    try {
      setLoading(true);
      const res = await API.get('/api/payments/received');
      console.debug('GET /api/payments/received response', res?.data);
      setProviderId(res?.data?.providerId || null);
      setOrders(res.data.orders || []);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch received orders', err);
      setError(err.response?.data?.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(orderId) {
    if (!window.confirm('Mark this order as completed?')) return;
    try {
      setSubmittingId(orderId);
      const res = await API.put(`/api/payments/${orderId}/complete`);
      // update locally
      setOrders((prev) => prev.filter((o) => o._id !== orderId));
      alert(res.data.message || 'Order approved');
    } catch (err) {
      console.error('Failed to approve order', err);
      alert(err.response?.data?.message || 'Failed to approve order');
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* If auth not ready, show loading */}
      {initializing && (
        <div className="min-h-screen bg-gray-50 p-6">
          <div className="max-w-4xl mx-auto">
            <div className="p-8 bg-white rounded shadow text-center">Checking authentication…</div>
          </div>
        </div>
      )}
      
      {!initializing && (
      <>
      {/* Provider navbar (matches /provider) */}
      <nav className="bg-white shadow-md py-3 px-6 sticky top-0 z-50">
        <div className="flex justify-between items-center max-w-7xl mx-auto">
          <div className="flex items-center gap-8">
            <Link to="/provider" className="flex items-center">
              <img
                src="https://storage.googleapis.com/workspace-0f70711f-8b4e-4d94-86f1-2a93ccde5887/image/6176a08a-8373-4b07-88c9-cb33b4d2040b.png"
                alt="UrbanPro logo"
                className="mr-2"
                height="40"
                width="40"
              />
              <h1 className="text-xl font-bold text-purple-800">UrbanPro</h1>
            </Link>
            <div className="hidden md:flex gap-6">
              <Link to="/provider" className="text-gray-600 hover:text-purple-800 transition font-medium">Provider Dashboard</Link>
              <Link to="/provider/orders" className="text-gray-600 hover:text-purple-800 transition font-medium">Orders</Link>
              <Link to="/provider/received" className="text-gray-600 hover:text-purple-800 transition font-medium">Orders Received</Link>
              <Link to="/provider/create" className="text-gray-600 hover:text-purple-800 transition font-medium">Create Service</Link>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-700">Welcome, <span className="font-semibold">{user?.name || 'Provider'}</span></span>
            <button
              onClick={() => { logout(); navigate('/'); }}
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold">Received Orders</h1>
            <p className="text-sm text-gray-600 mt-1">Orders assigned to you. Approve when the service is completed.</p>
          </div>
          <div className="text-sm text-gray-700">Total: <span className="font-semibold">{orders.length}</span></div>
        </div>

        {loading ? (
          <div className="p-6 bg-white rounded shadow">Loading orders...</div>
        ) : error ? (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded">{error}</div>
        ) : orders.length === 0 ? (
          <div className="p-6 bg-white rounded shadow">
            <div>No received orders yet.</div>
            <div className="text-xs text-gray-500 mt-2">Debug: providerId from API: <span className="font-mono">{providerId || 'none'}</span></div>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order._id} className="bg-white rounded shadow p-4 flex items-start justify-between">
                <div className="flex-1">
                  <div className="text-sm text-gray-600">Order ID</div>
                  <div className="font-mono text-sm break-words">{order._id}</div>
                  <div className="text-sm text-gray-500">{new Date(order.createdAt).toLocaleString()}</div>

                  <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <div className="text-sm text-gray-600">Customer</div>
                      <div className="font-semibold">{order.user?.name || order.user?.email}</div>
                      <div className="text-sm text-gray-500">{order.user?.phone}</div>
                    </div>

                    <div>
                      <div className="text-sm text-gray-600">Items</div>
                      <div className="text-sm">
                        {order.items?.map((it, idx) => (
                          <div key={idx} className="flex justify-between">
                            <div className="truncate pr-4">{it.service?.title || it.service}</div>
                            <div className="font-medium">{formatPrice((it.price || 0) * (it.quantity || 1))}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-sm text-gray-600">Total</div>
                      <div className="font-bold text-lg">{formatPrice(order.total)}</div>
                      {order.estimatedArrival && (
                        <div className="text-sm text-gray-500 mt-2">ETA: {new Date(order.estimatedArrival).toLocaleString()}</div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="ml-4 w-40 flex-shrink-0">
                  <div className="mb-4">
                    <div className="text-sm text-gray-600">Status</div>
                    <div className={`font-semibold ${order.orderStatus === 'completed' ? 'text-green-600' : 'text-indigo-600'}`}>{order.orderStatus}</div>
                  </div>
                  <button onClick={() => handleApprove(order._id)} disabled={submittingId === order._id} className="w-full py-2 bg-indigo-600 text-white rounded disabled:bg-gray-300">
                    {submittingId === order._id ? 'Approving...' : 'Approve'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <Footer />
      </>
      )}
    </div>
  );
}
