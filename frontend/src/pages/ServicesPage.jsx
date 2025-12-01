// src/pages/ServicesPage.jsx
import React, { useEffect, useState } from "react";
import API from "../api/api";
import Navbar from "../components/Layout/Navbar";
import Footer from "../components/Layout/Footer";
import { useCart } from "../context/CartContext";
import { useNavigate } from "react-router-dom";
import getFullUrl from "../utils/getFullUrl";

export default function ServicesPage() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [cartState, cartDispatch] = useCart(); // [state, dispatch]
  const navigate = useNavigate();

  useEffect(() => {
    loadServices();
    // eslint-disable-next-line
  }, []);

  const loadServices = async () => {
    setLoading(true);
    setErr("");
    try {
      const res = await API.get("/api/services");
      // expect an array
      const data = Array.isArray(res.data) ? res.data : (res.data?.services || []);
      setServices(data);
    } catch (e) {
      console.error("load services err", e);
      setErr(e?.response?.data?.message || "Failed to load services");
    } finally {
      setLoading(false);
    }
  };

  const findCartItem = (serviceId) => {
    return (cartState?.items || []).find((it) => (it.service?._id || it.service?.id) === serviceId);
  };

  const handleAddToCart = (service) => {
    cartDispatch({ type: "ADD", item: { service, quantity: 1 } });
  };

  const handleIncrease = (serviceId) => {
    cartDispatch({ type: "INCREASE", id: serviceId });
  };

  const handleDecrease = (serviceId) => {
    const current = findCartItem(serviceId);
    if (!current) return;
    if ((current.quantity || 1) <= 1) {
      // remove if going below 1
      cartDispatch({ type: "REMOVE", id: serviceId });
    } else {
      cartDispatch({ type: "DECREASE", id: serviceId });
    }
  };

  const handleRemove = (serviceId) => {
    cartDispatch({ type: "REMOVE", id: serviceId });
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      <main className="max-w-7xl mx-auto w-full px-4 py-10 flex-1">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">Services</h1>
          <div className="text-sm text-gray-600">Browse our available services and add to cart</div>
        </div>

        <div className="mb-6">
          <button
            onClick={() => navigate("/")}
            className="px-4 py-2 bg-white border rounded shadow text-sm"
          >
            ← Back to Home
          </button>
        </div>

        {loading ? (
          <div className="p-10 text-center">Loading services...</div>
        ) : err ? (
          <div className="p-6 text-red-600">{err}</div>
        ) : services.length === 0 ? (
          <div className="p-6 text-center text-gray-600">
            No services found.
            <div className="mt-4">
              <button onClick={loadServices} className="px-4 py-2 bg-blue-600 text-white rounded">Retry</button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((s) => {
              const id = s._id || s.id;
              const cartItem = findCartItem(id);
              const qty = cartItem ? cartItem.quantity || 1 : 0;
              const rawImg = s.imageUrl || s.image || "/images/service-placeholder.png";
              const img = getFullUrl(rawImg); // Convert to full URL
              const providerName = s.provider?.name || s.provider?.email || "Provider";

              return (
                <div key={id} className="bg-white rounded-lg shadow overflow-hidden flex flex-col">
                  <div className="relative">
                    <img 
                      src={img} 
                      alt={s.title} 
                      className="w-full h-44 object-cover" 
                      onError={(e) => {
                        console.warn('Image failed to load:', img);
                        e.target.src = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22176%22%3E%3Crect fill=%22%23f3f3f3%22 width=%22400%22 height=%22176%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23999%22 font-size=%2216%22%3EImage not available%3C/text%3E%3C/svg%3E';
                      }}
                    />
                  </div>

                  <div className="p-4 flex-1 flex flex-col">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-lg font-semibold">{s.title || "Untitled Service"}</h3>
                        <div className="text-xs text-gray-500 mt-1">By {providerName}</div>
                      </div>
                      <div className="text-lg font-bold">₹{s.price ?? 0}</div>
                    </div>

                    <p className="text-sm text-gray-600 mt-3 line-clamp-3">{s.description || "No description"}</p>

                    <div className="mt-4 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {!cartItem ? (
                          <button
                            onClick={() => handleAddToCart(s)}
                            className="px-3 py-2 bg-purple-700 text-white rounded shadow text-sm"
                            aria-label={`Add ${s.title} to cart`}
                          >
                            Add to cart
                          </button>
                        ) : (
                          <div className="flex items-center gap-2 border rounded">
                            <button
                              onClick={() => handleDecrease(id)}
                              className="px-3 py-1 text-gray-700"
                              aria-label={`Decrease quantity of ${s.title}`}
                            >
                              −
                            </button>

                            <div className="px-3 py-1 text-sm font-medium">{qty}</div>

                            <button
                              onClick={() => handleIncrease(id)}
                              className="px-3 py-1 text-gray-700"
                              aria-label={`Increase quantity of ${s.title}`}
                            >
                              +
                            </button>
                          </div>
                        )}
                        {cartItem && (
                          <button
                            onClick={() => handleRemove(id)}
                            className="px-2 py-1 text-xs text-red-600"
                            aria-label={`Remove ${s.title} from cart`}
                          >
                            Remove
                          </button>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() => navigate(`/service/${id}`)}
                          className="px-3 py-1 border rounded text-sm"
                          aria-label={`View ${s.title} details`}
                        >
                          View
                        </button>

                        {s.provider && s.provider._id && (
                          <button
                            onClick={() => navigate(`/provider/${s.provider._id}`)}
                            className="px-3 py-1 border rounded text-sm"
                            aria-label={`Open provider ${providerName}`}
                          >
                            Provider
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
