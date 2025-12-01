import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Footer from '../components/Layout/Footer';
import API from '../api/api';
import formatPrice from '../utils/formatPrice';
import { useAuth } from '../context/AuthContext';

function Badge({ children, type = 'neutral' }) {
  const base = 'inline-block px-2 py-0.5 rounded-full text-xs font-semibold';
  const map = {
    success: 'bg-green-100 text-green-800',
    danger: 'bg-red-100 text-red-800',
    warning: 'bg-yellow-100 text-yellow-800',
    info: 'bg-indigo-100 text-indigo-800',
    neutral: 'bg-gray-100 text-gray-800'
  };
  return <span className={`${base} ${map[type] || map.neutral}`}>{children}</span>;
}

export default function ServiceProviderDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [receivedOrders, setReceivedOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [receivedLoading, setReceivedLoading] = useState(false);
  const [receivedError, setReceivedError] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [estimatedArrival, setEstimatedArrival] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [tab, setTab] = useState('pending');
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
    fetchPendingOrders();
    fetchReceivedOrders();
    const id = setInterval(() => { fetchPendingOrders(); fetchReceivedOrders(); }, 30_000);
    return () => clearInterval(id);
  }, [user, navigate]);

  async function fetchPendingOrders() {
    try {
      setLoading(true);
      const res = await API.get('/api/payments/pending-orders');
      setOrders(res.data.orders || []);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch pending orders', err);
      setError(err.response?.data?.message || 'Failed to load pending orders');
    } finally {
      setLoading(false);
    }
  }

  async function fetchReceivedOrders() {
    try {
      setReceivedLoading(true);
      const res = await API.get('/api/payments/received');
      setReceivedOrders(res.data.orders || []);
      setReceivedError(null);
    } catch (err) {
      console.error('Failed to fetch received orders', err);
      setReceivedError(err.response?.data?.message || 'Failed to load received orders');
    } finally {
      setReceivedLoading(false);
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter === 'accepted' && o.orderStatus !== 'accepted') return false;
      if (filter === 'pending' && o.orderStatus !== 'pending') return false;
      if (filter === 'rejected' && o.orderStatus !== 'rejected') return false;
      if (!q) return true;
      return (
        String(o._id).includes(q) ||
        (o.user?.name || '').toLowerCase().includes(q) ||
        (o.user?.email || '').toLowerCase().includes(q) ||
        (o.items || []).some(it => (it.service?.title || it.service || '').toLowerCase().includes(q))
      );
    }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [orders, query, filter]);

  async function handleAccept(orderId) {
    if (!estimatedArrival) {
      alert('Please enter estimated arrival time');
      return;
    }
    try {
      setSubmitting(true);
      const res = await API.put(`/api/payments/${orderId}/accept`, { estimatedArrival });
      // Remove from pending and add to received
      setOrders((prev) => prev.filter((o) => o._id !== orderId));
      if (res.data && res.data.order) setReceivedOrders((prev) => [res.data.order, ...prev]);
      setSelectedOrder(null);
      setEstimatedArrival('');
      
      // Re-fetch both lists to ensure data consistency
      setTimeout(() => {
        fetchPendingOrders();
        fetchReceivedOrders();
      }, 500);
    } catch (err) {
      console.error('Failed to accept order', err);
      alert(err.response?.data?.message || 'Failed to accept order');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReject(orderId) {
    if (!window.confirm('Are you sure you want to reject this order?')) return;
    try {
      setSubmitting(true);
      await API.put(`/api/payments/${orderId}/reject`);
      setOrders((prev) => prev.filter((o) => o._id !== orderId));
      setSelectedOrder(null);
      
      // Re-fetch pending orders to reflect rejection
      setTimeout(() => {
        fetchPendingOrders();
      }, 500);
    } catch (err) {
      console.error('Failed to reject order', err);
      alert(err.response?.data?.message || 'Failed to reject order');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleComplete(orderId) {
    if (!window.confirm('Mark this order as completed?')) return;
    try {
      setSubmitting(true);
      const res = await API.put(`/api/payments/${orderId}/complete`);
      setReceivedOrders((prev) => prev.filter((o) => o._id !== orderId));
      setSelectedOrder(null);
      alert(res.data?.message || 'Order marked completed');
      
      // Re-fetch received orders to reflect completion
      setTimeout(() => {
        fetchReceivedOrders();
      }, 500);
    } catch (err) {
      console.error('Failed to complete order', err);
      alert(err.response?.data?.message || 'Failed to complete order');
    } finally {
      setSubmitting(false);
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
      {/* Professional Navbar */}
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
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold">Provider Orders</h1>
            <p className="text-sm text-gray-600 mt-1">Manage incoming orders and your assigned jobs</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-sm text-gray-700">Showing <span className="font-semibold">{tab === 'pending' ? filtered.length : receivedOrders.length}</span> orders</div>
            <button onClick={() => { fetchPendingOrders(); fetchReceivedOrders(); }} className="px-3 py-2 bg-indigo-600 text-white rounded">Refresh</button>
          </div>
        </div>

        <div className="mb-4 flex items-center gap-2">
          <button onClick={() => setTab('pending')} className={`px-3 py-2 rounded ${tab === 'pending' ? 'bg-indigo-600 text-white' : 'bg-white border'}`}>
            Pending ({orders.length})
          </button>
          <button onClick={() => setTab('received')} className={`px-3 py-2 rounded ${tab === 'received' ? 'bg-indigo-600 text-white' : 'bg-white border'}`}>
            Received ({receivedOrders.length})
          </button>
        </div>

        {tab === 'pending' ? (
          loading ? (
            <div className="p-6 bg-white rounded shadow">Loading orders...</div>
          ) : error ? (
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded">{error}</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <div className="lg:col-span-3">
                <div className="bg-white rounded shadow p-4 mb-4 flex items-center gap-3">
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by order id, customer, or service" className="flex-1 px-3 py-2 border rounded" />
                  <select value={filter} onChange={(e) => setFilter(e.target.value)} className="px-3 py-2 border rounded">
                    <option value="all">All</option>
                    <option value="pending">Pending</option>
                    <option value="accepted">Accepted</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                <div className="bg-white rounded shadow overflow-hidden">
                  <table className="min-w-full table-auto">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left px-4 py-3 text-xs font-medium text-gray-600">Order</th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-gray-600">Customer</th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-gray-600">Items</th>
                        <th className="text-right px-4 py-3 text-xs font-medium text-gray-600">Total</th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-gray-600">Payment</th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-gray-600">Status</th>
                        <th className="px-4 py-3 text-xs font-medium text-gray-600">When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((order) => (
                        <tr key={order._id} className="border-t hover:bg-gray-50 cursor-pointer" onClick={() => setSelectedOrder(order)}>
                          <td className="px-4 py-3 align-top">
                            <div className="font-mono text-sm">{order._id}</div>
                            <div className="text-xs text-gray-500">#{String(order._id).slice(-6)}</div>
                          </td>
                          <td className="px-4 py-3 align-top">
                            <div className="font-semibold">{order.user?.name || 'Customer'}</div>
                            <div className="text-xs text-gray-500">{order.user?.phone || order.user?.email}</div>
                          </td>
                          <td className="px-4 py-3 align-top text-sm">{order.items?.length || 0}</td>
                          <td className="px-4 py-3 align-top text-right font-semibold">{formatPrice(order.total)}</td>
                          <td className="px-4 py-3 align-top">{order.paymentStatus === 'succeeded' ? <Badge type="success">Paid</Badge> : order.paymentStatus === 'failed' ? <Badge type="danger">Failed</Badge> : <Badge type="warning">Pending</Badge>}</td>
                          <td className="px-4 py-3 align-top">{order.orderStatus === 'accepted' ? <Badge type="info">Accepted</Badge> : order.orderStatus === 'rejected' ? <Badge type="danger">Rejected</Badge> : <Badge type="neutral">Awaiting</Badge>}</td>
                          <td className="px-4 py-3 align-top text-xs text-gray-500">{new Date(order.createdAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <aside className="bg-white rounded shadow p-6 sticky top-24">
                {filtered.length === 0 ? (
                  <div className="flex flex-col items-center justify-center text-center py-12">
                    <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">No {tab} orders</h3>
                    <p className="text-sm text-gray-500">There are currently no {tab} orders. Check back soon!</p>
                  </div>
                ) : !selectedOrder ? (
                  <div className="flex flex-col items-center justify-center text-center py-12">
                    <svg className="w-16 h-16 text-indigo-200 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">Select an Order</h3>
                    <p className="text-sm text-gray-600">Click on an order from the list to view details and take action.</p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {/* Order Header */}
                    <div className="pb-4 border-b">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-lg font-bold text-gray-800">Order Details</h3>
                        <div className="px-2 py-1 bg-blue-100 rounded text-xs font-semibold text-blue-800">#{String(selectedOrder._id).slice(-6)}</div>
                      </div>
                      <div className="text-xs text-gray-500">{new Date(selectedOrder.createdAt).toLocaleString()}</div>
                    </div>

                    {/* Service Name */}
                    {selectedOrder.serviceName && (
                      <div>
                        <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Service</div>
                        <div className="px-3 py-2 bg-indigo-50 rounded border border-indigo-200">
                          <div className="font-semibold text-gray-800">{selectedOrder.serviceName}</div>
                        </div>
                      </div>
                    )}

                    {/* Customer Info */}
                    <div>
                      <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Customer</div>
                      <div className="font-semibold text-gray-800">{selectedOrder.user?.name || 'Unknown'}</div>
                      <div className="text-sm text-gray-600 mt-1">
                        {selectedOrder.user?.phone && <div>📱 {selectedOrder.user.phone}</div>}
                        {selectedOrder.user?.email && <div>✉️ {selectedOrder.user.email}</div>}
                      </div>
                    </div>

                    {/* Delivery Address */}
                    {selectedOrder.userAddress && (
                      <div>
                        <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">📍 Delivery Address</div>
                        <div className="px-3 py-2 bg-green-50 rounded border border-green-200">
                          <div className="text-sm text-gray-800 font-medium">{selectedOrder.userAddress}</div>
                        </div>
                      </div>
                    )}

                    {/* Items */}
                    <div>
                      <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Items ({selectedOrder.items?.length || 0})</div>
                      <div className="space-y-2 bg-gray-50 rounded p-3">
                        {selectedOrder.items?.map((it, idx) => (
                          <div key={idx} className="flex justify-between text-sm">
                            <div className="truncate text-gray-700 font-medium flex-1 mr-2">{it.service?.title || it.service}</div>
                            <div className="text-right whitespace-nowrap">
                              <div className="font-semibold text-gray-800">{formatPrice((it.price || 0) * (it.quantity || 1))}</div>
                              <div className="text-xs text-gray-500">{it.quantity}x</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Total */}
                    <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded p-4 border border-purple-100">
                      <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">Total Amount</div>
                      <div className="text-2xl font-bold text-purple-700">{formatPrice(selectedOrder.total)}</div>
                      <div className="text-xs text-gray-500 mt-1">Payment: <span className={selectedOrder.paymentStatus === 'succeeded' ? 'text-green-600 font-semibold' : 'text-yellow-600 font-semibold'}>{selectedOrder.paymentStatus}</span></div>
                    </div>

                    {/* Estimated Arrival (Pending/Received) */}
                    {tab === 'pending' && (
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">Estimated Arrival *</label>
                        <input
                          type="datetime-local"
                          value={estimatedArrival}
                          onChange={(e) => setEstimatedArrival(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <div className="text-xs text-gray-500 mt-1">Required to accept the order</div>
                      </div>
                    )}
                    
                    {tab === 'received' && selectedOrder.estimatedArrival && (
                      <div className="bg-blue-50 rounded p-3 border border-blue-200">
                        <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">ETA</div>
                        <div className="text-sm font-semibold text-blue-700">{new Date(selectedOrder.estimatedArrival).toLocaleString()}</div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="space-y-2 pt-2">
                      {tab === 'pending' ? (
                        <>
                          <button
                            onClick={() => handleAccept(selectedOrder._id)}
                            disabled={submitting || !estimatedArrival}
                            className="w-full py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white font-semibold rounded transition"
                          >
                            {submitting ? '⏳ Accepting...' : '✓ Accept Order'}
                          </button>
                          <button
                            onClick={() => handleReject(selectedOrder._id)}
                            disabled={submitting}
                            className="w-full py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white font-semibold rounded transition"
                          >
                            {submitting ? 'Processing...' : '✕ Reject Order'}
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => handleComplete(selectedOrder._id)}
                          disabled={submitting}
                          className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-semibold rounded transition"
                        >
                          {submitting ? '⏳ Processing...' : '✓ Mark Complete'}
                        </button>
                      )}
                    </div>

                    <div className="text-xs text-gray-500 text-center pt-2 border-t">
                      {tab === 'pending' ? 'Accepting assigns you and notifies the customer of your ETA.' : 'Completing this order will update the status for the customer.'}
                    </div>
                  </div>
                )}
              </aside>
            </div>
          )
        ) : (
          receivedLoading ? (
            <div className="p-6 bg-white rounded shadow">Loading received orders...</div>
          ) : receivedError ? (
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded">{receivedError}</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <div className="lg:col-span-3">
                <div className="bg-white rounded shadow p-4 mb-4">
                  <div className="text-sm text-gray-600 mb-2">Received Orders</div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full table-auto">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="text-left px-4 py-3 text-xs font-medium text-gray-600">Order</th>
                          <th className="text-left px-4 py-3 text-xs font-medium text-gray-600">Customer</th>
                          <th className="text-left px-4 py-3 text-xs font-medium text-gray-600">Items</th>
                          <th className="text-right px-4 py-3 text-xs font-medium text-gray-600">Total</th>
                          <th className="text-left px-4 py-3 text-xs font-medium text-gray-600">Status</th>
                          <th className="px-4 py-3 text-xs font-medium text-gray-600">When</th>
                        </tr>
                      </thead>
                      <tbody>
                        {receivedOrders.map((order) => (
                          <tr key={order._id} className="border-t hover:bg-gray-50 cursor-pointer" onClick={() => setSelectedOrder(order)}>
                            <td className="px-4 py-3 align-top">
                              <div className="font-mono text-sm">{order._id}</div>
                              <div className="text-xs text-gray-500">#{String(order._id).slice(-6)}</div>
                            </td>
                            <td className="px-4 py-3 align-top">
                              <div className="font-semibold">{order.user?.name || 'Customer'}</div>
                              <div className="text-xs text-gray-500">{order.user?.phone || order.user?.email}</div>
                            </td>
                            <td className="px-4 py-3 align-top text-sm">{order.items?.length || 0}</td>
                            <td className="px-4 py-3 align-top text-right font-semibold">{formatPrice(order.total)}</td>
                            <td className="px-4 py-3 align-top">{order.orderStatus === 'accepted' ? <Badge type="info">Accepted</Badge> : order.orderStatus === 'completed' ? <Badge type="success">Completed</Badge> : <Badge type="neutral">{order.orderStatus}</Badge>}</td>
                            <td className="px-4 py-3 align-top text-xs text-gray-500">{new Date(order.createdAt).toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <aside className="bg-white rounded shadow p-4">
                {selectedOrder ? (
                  <div className="space-y-4 w-72">
                    <div>
                      <div className="text-sm text-gray-600">Order</div>
                      <div className="font-mono break-words">{selectedOrder._id}</div>
                      <div className="text-xs text-gray-500">{new Date(selectedOrder.createdAt).toLocaleString()}</div>
                    </div>

                    <div>
                      <div className="text-sm text-gray-600">Customer</div>
                      <div className="font-semibold">{selectedOrder.user?.name}</div>
                      <div className="text-xs text-gray-500">{selectedOrder.user?.phone || selectedOrder.user?.email}</div>
                    </div>

                    <div>
                      <div className="text-sm text-gray-600">Items</div>
                      <div className="text-sm">
                        {selectedOrder.items?.map((it, idx) => (
                          <div key={idx} className="flex justify-between">
                            <div className="truncate">{it.service?.title || it.service}</div>
                            <div className="font-medium">{formatPrice((it.price || 0) * (it.quantity || 1))}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-sm text-gray-600">Total</div>
                      <div className="text-xl font-bold">{formatPrice(selectedOrder.total)}</div>
                      {selectedOrder.estimatedArrival && <div className="text-sm text-gray-500 mt-1">ETA: {new Date(selectedOrder.estimatedArrival).toLocaleString()}</div>}
                    </div>

                    <div className="space-y-2">
                      <button onClick={() => handleComplete(selectedOrder._id)} disabled={submitting} className="w-full py-2 bg-indigo-600 text-white rounded disabled:bg-gray-300">{submitting ? 'Processing...' : 'Mark Complete'}</button>
                    </div>

                    <div className="text-xs text-gray-500">Marking completed will update the order status for the customer.</div>
                  </div>
                ) : (
                  <div className="w-72 text-center text-gray-500">Select an order to view details and mark it complete.</div>
                )}
              </aside>
            </div>
          )
        )}
      </main>
      <Footer />
      </>
      )}
    </div>
  );
}
