// src/pages/CreateService.jsx
import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import API from "../api/api";

export default function CreateService() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get("edit");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(false);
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
    if (editId) loadService(editId);
    // eslint-disable-next-line
  }, [editId, user, navigate]);

  const loadService = async (id) => {
    try {
      const res = await API.get(`/api/services/${id}`);
      const s = res.data;
      setTitle(s.title || "");
      setDescription(s.description || "");
      setPrice(s.price || "");
      setCategory(s.category || "");
    } catch (e) {
      console.error("loadService err", e);
      alert("Failed to load service");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !price) return alert("Title and price required");
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("description", description);
      formData.append("price", price);
      formData.append("category", category);
      if (imageFile) formData.append("image", imageFile);

      let res;
      if (editId) {
        res = await API.put(`/api/services/${editId}`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        alert("Service updated");
        // keep existing behavior for edits
        navigate("/provider");
      } else {
        res = await API.post("/api/services", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        alert("Service created");
        // After create, navigate to provider dashboard
        navigate("/provider");
      }
    } catch (e) {
      console.error("save service err", e);
      alert(e?.response?.data?.message || "Failed to save service");
    } finally {
      setLoading(false);
    }
  };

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
        <div className="max-w-3xl mx-auto bg-white p-6 rounded shadow">
          <h2 className="text-xl font-semibold mb-4">{editId ? "Edit Service" : "Create Service"}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 p-2 border rounded w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 p-2 border rounded w-full"
              rows={4}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium">Price (INR)</label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1 p-2 border rounded w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Category</label>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 p-2 border rounded w-full"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium">Image</label>
            <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files[0])} />
          </div>

          <div className="flex gap-3">
            <button type="submit" disabled={loading} className="px-4 py-2 bg-indigo-600 text-white rounded">
              {loading ? "Saving..." : editId ? "Update Service" : "Create Service"}
            </button>
            <button type="button" onClick={() => navigate("/provider")} className="px-4 py-2 border rounded">
              Cancel
            </button>
          </div>
          </form>
        </div>
      </main>
      </>
      )}
    </div>
  );
}
