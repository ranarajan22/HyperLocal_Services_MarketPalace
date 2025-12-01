// src/pages/ProviderDashboard.jsx
import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";
import getFullUrl from '../utils/getFullUrl';
import { useNavigate, Link } from "react-router-dom";

export default function ProviderDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [updatingImageId, setUpdatingImageId] = useState(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    // Check user role strictly - redirect if not professional
    if (!user) {
      setInitializing(false);
      return;
    }
    
    // Strict role check - redirect non-professionals immediately
    if (user.role !== "professional") {
      navigate("/", { replace: true });
      return;
    }
    
    setInitializing(false);
    load();
    // eslint-disable-next-line
  }, [user, navigate]);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    setErr("");
    try {
      // GET provider services - backend endpoint assumed to be /api/services/provider/:providerId
      const res = await API.get(`/api/services/provider/${user._id}`);
      // backend might return array directly or { services: [...] }
      const data = Array.isArray(res.data) ? res.data : (res.data?.services || []);
      setServices(data);
    } catch (e) {
      console.error("load provider services err", e);
      setErr("Failed to load services. Try refreshing.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this service? This action cannot be undone.")) return;
    setDeletingId(id);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert('You must be logged in to delete services');
        setDeletingId(null);
        return;
      }
      console.debug('Deleting service', id);
      const res = await API.delete(`/api/services/${id}`);
      console.debug('Delete response', res?.status, res?.data);
      // refresh from server to keep authoritative state
      await load();
    } catch (e) {
      console.error("delete err", e, e?.response?.data);
      const msg = e?.response?.data?.message || e?.message || 'Failed to delete';
      alert(msg + (e?.response?.status ? ` (HTTP ${e.response.status})` : ''));
    } finally {
      setDeletingId(null);
    }
  };

  const handleUpdateImage = async (id) => {
    const fileInput = document.getElementById(`image-input-${id}`);
    if (!fileInput) {
      alert('File input not found');
      return;
    }

    const file = fileInput.files[0];
    if (!file) {
      alert('Please select an image file');
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file');
      return;
    }

    setUpdatingImageId(id);
    try {
      const formData = new FormData();
      formData.append('image', file);

      console.debug('Uploading image for service:', id);
      const res = await API.put(`/api/services/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      console.debug('Image update response', res?.status, res?.data);
      
      alert('Image updated successfully!');
      // Refresh the services list to show updated image
      await load();
    } catch (e) {
      console.error('Image upload error', e, e?.response?.data);
      const msg = e?.response?.data?.message || e?.message || 'Failed to update image';
      alert(msg + (e?.response?.status ? ` (HTTP ${e.response.status})` : ''));
    } finally {
      setUpdatingImageId(null);
      // Clear file input
      if (fileInput) fileInput.value = '';
    }
  };

  const handleImageFileChange = async (id, event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file');
      return;
    }

    setUpdatingImageId(id);
    try {
      const formData = new FormData();
      formData.append('image', file);

      console.debug('Uploading image for service:', id);
      const res = await API.put(`/api/services/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      console.debug('Image update response', res?.status, res?.data);
      
      alert('Image updated successfully!');
      // Refresh the services list to show updated image
      await load();
    } catch (e) {
      console.error('Image upload error', e, e?.response?.data);
      const msg = e?.response?.data?.message || e?.message || 'Failed to update image';
      alert(msg + (e?.response?.status ? ` (HTTP ${e.response.status})` : ''));
    } finally {
      setUpdatingImageId(null);
      // Clear file input
      event.target.value = '';
    }
  };

  // If auth not ready yet
  if (initializing) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="p-8 bg-white rounded shadow text-center">Checking authentication…</div>
        </div>
      </div>
    );
  }

  // If no user or not a professional, show a friendly message
  if (!user || user.role !== "professional") {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto bg-white rounded shadow p-8 text-center">
          <h2 className="text-2xl font-semibold mb-3">Provider Dashboard</h2>
          <p className="text-gray-600 mb-4">
            You need to be logged in as a <strong>professional</strong> to access this page.
          </p>

          {user ? (
            <>
              <p className="text-sm text-gray-500 mb-4">Your account role: <strong>{user.role}</strong></p>
              <div className="flex justify-center gap-3">
                <button onClick={() => navigate("/")} className="px-4 py-2 border rounded">Go to Home</button>
                <Link to="/register" className="px-4 py-2 bg-purple-700 text-white rounded">Become a Professional</Link>
              </div>
            </>
          ) : (
            <div className="flex justify-center gap-3">
              <Link to="/login" className="px-4 py-2 bg-blue-600 text-white rounded">Login</Link>
              <Link to="/register" className="px-4 py-2 border rounded">Register</Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Normal provider UI
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Provider navbar */}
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

      <main className="flex-1 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold">Provider Dashboard</h1>
              <p className="text-gray-600">
                Hello, <span className="font-semibold">{user?.name || user?.email}</span>
              </p>
            </div>

            <div className="flex gap-3">
              <Link
                to="/provider/create"
                className="px-4 py-2 bg-green-600 text-white rounded shadow"
                aria-label="Create service"
              >
                + Create Service
              </Link>

              <button
                onClick={load}
                className={`px-4 py-2 bg-blue-600 text-white rounded shadow ${loading ? "opacity-60 cursor-not-allowed" : ""}`}
                disabled={loading}
                aria-label="Refresh services"
              >
                Refresh
              </button>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-4">
          {loading ? (
            <div className="p-10 text-center">Loading services...</div>
          ) : err ? (
            <div className="p-6 text-red-600">{err}</div>
          ) : services.length === 0 ? (
            <div className="p-6 text-center text-gray-600">
              <div className="mb-3">You have no services yet.</div>
              <div>
                <Link to="/provider/create" className="px-4 py-2 bg-green-600 text-white rounded">Create your first service</Link>
              </div>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {services.map((s) => {
                const id = s._id || s.id;
                return (
                  <div key={id} className="border rounded-lg p-4 flex gap-4 items-start">
                    <div className="relative w-28 h-20">
                      <img
                        src={getFullUrl(s.imageUrl || s.image || '/images/service-placeholder.png')}
                        alt={s.title || s.name || "Service image"}
                        className="w-28 h-20 object-cover rounded"
                      />
                      {/* Update Image Button */}
                      <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 rounded transition-opacity flex items-center justify-center">
                        <label className="px-2 py-1 bg-white text-black rounded text-xs font-semibold cursor-pointer hover:bg-gray-200">
                          Change
                          <input
                            id={`image-input-${id}`}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={updatingImageId === id}
                            onChange={(e) => handleImageFileChange(id, e)}
                          />
                        </label>
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-semibold">{s.title || s.name || "Untitled Service"}</h3>
                          <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                            {s.description || "No description provided."}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold">₹{s.price ?? s.rate ?? 0}</div>
                          {s.category && <div className="text-xs text-gray-500 mt-1">{s.category}</div>}
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="text-xs text-gray-500">
                          {/* Optional provider meta */}
                          {s.createdAt ? new Date(s.createdAt).toLocaleDateString() : null}
                        </div>

                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              const fileInput = document.getElementById(`image-input-${id}`);
                              fileInput?.click();
                            }}
                            className={`px-3 py-1 border rounded text-sm ${updatingImageId === id ? 'opacity-50 cursor-not-allowed' : ''}`}
                            disabled={updatingImageId === id}
                            aria-label={`Update image for ${s.title}`}
                          >
                            {updatingImageId === id ? 'Updating...' : 'Update Image'}
                          </button>

                          <button
                            onClick={() => navigate(`/provider/create?edit=${id}`)}
                            className="px-3 py-1 border rounded text-sm"
                            aria-label={`Edit ${s.title}`}
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => handleDelete(id)}
                            className="px-3 py-1 bg-red-600 text-white rounded text-sm"
                            disabled={deletingId === id}
                            aria-label={`Delete ${s.title}`}
                          >
                            {deletingId === id ? "Deleting..." : "Delete"}
                          </button>

                          <button
                            onClick={() => window.open(`/service/${id}`, "_blank")}
                            className="px-3 py-1 border rounded text-sm"
                            aria-label={`View ${s.title} on public listing`}
                          >
                            View
                          </button>

                          <button
                            onClick={() => window.open(`/services`, "_blank")}
                            className="px-3 py-1 border rounded text-sm"
                            aria-label="Open public services listing"
                          >
                            View All
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        </div>
      </main>
    </div>
  );
}
