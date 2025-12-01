// src/pages/CartPage.jsx
import React, { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Layout/Navbar";
import Footer from "../components/Layout/Footer";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import formatPrice from "../utils/formatPrice";
import getFullUrl from "../utils/getFullUrl";

/**
 * CartPage
 * - includes header (Navbar) and footer
 * - responsive layout with item list + summary
 * - promo code and shipping placeholder
 */
export default function CartPage() {
  const cartHook = useCart();
  const [state = { items: [] }, dispatch = () => {}] = Array.isArray(cartHook)
    ? cartHook
    : [{ items: [] }, () => {}];

  const { user } = useAuth();
  const navigate = useNavigate();

  // promo / discount state
  const [promo, setPromo] = useState("");
  const [discount, setDiscount] = useState(0);
  const [promoMessage, setPromoMessage] = useState("");

  // address editing state (persisted to localStorage)
  const [editingAddress, setEditingAddress] = useState(false);
  const [address, setAddress] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("cartAddress") || "Gunupur, Odisha";
      setAddress(saved);
    } catch (err) {
      setAddress("Gunupur, Odisha");
    }
  }, []);

  const handleSaveAddress = () => {
    try {
      localStorage.setItem("cartAddress", address || "");
    } catch (err) {
      console.warn("Unable to save address to localStorage", err);
    }
    setEditingAddress(false);
  };

  const handleCancelAddress = () => {
    try {
      const saved = localStorage.getItem("cartAddress") || "Gunupur, Odisha";
      setAddress(saved);
    } catch (err) {
      setAddress("Gunupur, Odisha");
    }
    setEditingAddress(false);
  };

  // derived totals
  const subtotal = useMemo(
    () =>
      (state.items || []).reduce(
        (s, it) => s + (Number(it.service?.price || 0) * (Number(it.quantity) || 1)),
        0
      ),
    [state.items]
  );

  const taxRate = 0.18;
  const tax = Math.round(subtotal * taxRate);
  const serviceFee = Math.round(subtotal * 0.03);
  const total = Math.max(0, subtotal + tax + serviceFee - discount);

  // cart actions
  const increase = (id) => dispatch({ type: "INCREASE", id });
  const decrease = (id) => dispatch({ type: "DECREASE", id });
  const removeItem = (id) => dispatch({ type: "REMOVE", id });
  const updateQty = (id, v) => {
    const n = Number(v) || 1;
    dispatch({ type: "UPDATE_QTY", id, quantity: Math.max(1, Math.floor(n)) });
  };
  const clearCart = () => dispatch({ type: "CLEAR" });

  const handleApplyPromo = () => {
    // simple promo demo
    if (!promo) {
      setPromoMessage("Enter a promo code");
      return;
    }
    if (promo.trim().toUpperCase() === "URBAN20") {
      const d = Math.round(subtotal * 0.2); // 20% off
      setDiscount(d);
      setPromoMessage(`Promo applied — ${formatPrice(d)} off`);
    } else if (promo.trim().toUpperCase() === "WELCOME50") {
      const d = 50;
      setDiscount(d);
      setPromoMessage(`Promo applied — ${formatPrice(d)} off`);
    } else {
      setDiscount(0);
      setPromoMessage("Invalid promo code");
    }
  };

  const handleCheckout = () => {
    if (!state.items || state.items.length === 0) return;
    if (!user) {
      navigate("/login");
      return;
    }
    navigate("/checkout");
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="text-3xl font-semibold text-gray-800 mb-6">Your Cart</h1>

        {(!state.items || state.items.length === 0) ? (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <svg className="mx-auto mb-6" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 3h2l.4 2M7 13h10l4-8H5.4"></path>
              <circle cx="10" cy="20" r="1"></circle>
              <circle cx="20" cy="20" r="1"></circle>
            </svg>
            <h2 className="text-xl font-medium text-gray-800">Your cart is empty</h2>
            <p className="text-gray-600 mt-2">Add services to your cart from the homepage or service pages.</p>
            <div className="mt-6 flex justify-center gap-3">
              <button onClick={() => navigate("/services")} className="px-5 py-2 bg-indigo-600 text-white rounded-md shadow hover:bg-indigo-700">Browse Services</button>
              <button onClick={() => navigate("/")} className="px-5 py-2 bg-white border rounded-md">Back to Home</button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* cart items list */}
            <section className="lg:col-span-2 space-y-4">
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-lg font-medium text-gray-700 mb-4">Items</h2>

                <div className="divide-y">
                  {state.items.map((it) => {
                    const rawImg = it.service?.imageUrl || it.service?.image || "/images/service-placeholder.png";
                    const imgSrc = getFullUrl(rawImg) || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='90'%3E%3Crect fill='%23f3f3f3' width='160' height='90'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%23999' font-size='12'%3ENo image%3C/text%3E%3C/svg%3E";

                    return (
                      <div key={it.service._id} className="flex gap-4 py-4 items-center">
                        <img
                          src={imgSrc}
                          alt={it.service.title}
                          className="w-28 h-20 object-cover rounded-md flex-shrink-0"
                          onError={(e) => {
                            console.warn('Cart image failed to load:', imgSrc);
                            e.target.src = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22160%22 height=%2290%22%3E%3Crect fill=%22%23f3f3f3%22 width=%22160%22 height=%2290%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23999%22 font-size=%2212%22%3ENo image%3C/text%3E%3C/svg%3E';
                          }}
                        />

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <h3 className="text-md font-semibold text-gray-800">{it.service.title}</h3>
                              <p className="text-sm text-gray-500 mt-1 line-clamp-2">{it.service.description || ""}</p>
                            </div>
                            <div className="text-right">
                              <div className="text-gray-800 font-semibold">{formatPrice(it.service.price)}</div>
                              <div className="text-sm text-gray-500">each</div>
                            </div>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-4">
                            <div className="flex items-center border rounded-md overflow-hidden">
                              <button onClick={() => decrease(it.service._id)} className="px-3 py-1 bg-gray-100 hover:bg-gray-200">−</button>
                              <input
                                aria-label="Quantity"
                                value={it.quantity}
                                onChange={(e) => updateQty(it.service._id, e.target.value)}
                                className="w-14 text-center border-0 outline-none"
                              />
                              <button onClick={() => increase(it.service._id)} className="px-3 py-1 bg-gray-100 hover:bg-gray-200">+</button>
                            </div>

                            <div className="flex items-center gap-3">
                              <button onClick={() => removeItem(it.service._id)} className="text-sm text-red-600 hover:underline">Remove</button>
                              <div className="text-sm text-gray-600">{formatPrice((it.service.price || 0) * (it.quantity || 1))}</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6 flex justify-between items-center">
                  <button onClick={clearCart} className="text-sm text-gray-600 hover:underline">Clear cart</button>
                  <div className="text-sm text-gray-500">Need help? <a href="mailto:support@urbanpro.example" className="text-indigo-600">Contact support</a></div>
                </div>
              </div>

              {/* shipping & promo */}
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-medium text-gray-700 mb-3">Shipping & Details</h3>
                <div className="text-sm text-gray-600">
                  Your address:
                  {!editingAddress ? (
                    <span className="ml-2">
                      <strong className="text-gray-800">{address}</strong>
                      <button
                        onClick={() => setEditingAddress(true)}
                        className="ml-3 text-sm px-2 py-1 bg-white border rounded text-indigo-600 hover:bg-indigo-50"
                      >
                        Edit
                      </button>
                    </span>
                  ) : (
                    <span className="ml-2 flex items-center gap-2">
                      <input
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="border rounded px-2 py-1 w-64"
                        aria-label="Delivery address"
                      />
                      <button onClick={handleSaveAddress} className="px-3 py-1 bg-indigo-600 text-white rounded">Save</button>
                      <button onClick={handleCancelAddress} className="px-3 py-1 bg-white border rounded">Cancel</button>
                    </span>
                  )}
                </div>
                <div className="mt-4">
                  <label className="block text-sm text-gray-700">Promo code</label>
                  <div className="mt-2 flex gap-2">
                    <input value={promo} onChange={(e) => setPromo(e.target.value)} placeholder="Enter code (e.g. URBAN20)" className="flex-1 border rounded-md px-3 py-2" />
                    <button onClick={handleApplyPromo} className="px-4 py-2 bg-indigo-600 text-white rounded-md">Apply</button>
                  </div>
                  {promoMessage && <div className="mt-2 text-sm text-green-600">{promoMessage}</div>}
                </div>
              </div>
            </section>

            {/* summary */}
            <aside className="space-y-4">
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-medium text-gray-700 mb-4">Order Summary</h3>

                <div className="flex justify-between py-2 text-sm text-gray-600">
                  <div>Subtotal</div>
                  <div>{formatPrice(subtotal)}</div>
                </div>

                <div className="flex justify-between py-2 text-sm text-gray-600">
                  <div>Tax (18%)</div>
                  <div>{formatPrice(tax)}</div>
                </div>

                <div className="flex justify-between py-2 text-sm text-gray-600">
                  <div>Service fee</div>
                  <div>{formatPrice(serviceFee)}</div>
                </div>

                {discount > 0 && (
                  <div className="flex justify-between py-2 text-sm text-green-700">
                    <div>Discount</div>
                    <div>-{formatPrice(discount)}</div>
                  </div>
                )}

                <hr className="my-3" />

                <div className="flex justify-between items-center text-lg font-semibold">
                  <div>Total</div>
                  <div>{formatPrice(total)}</div>
                </div>

                <button onClick={handleCheckout} className="mt-4 w-full px-4 py-3 bg-indigo-600 text-white rounded-md shadow hover:bg-indigo-700">
                  {user ? "Proceed to Checkout" : "Sign in to Checkout"}
                </button>

                <button onClick={() => navigate("/services")} className="mt-3 w-full px-4 py-2 border rounded-md">
                  Continue shopping
                </button>
              </div>

              {/* safety & support */}
              <div className="bg-white rounded-lg shadow-sm p-4 text-sm text-gray-600">
                <div className="mb-2">Secure payments • Background-verified pros • 24x7 support</div>
                <div className="text-xs text-gray-500">By placing an order, you agree to our <a href="/terms" className="underline">Terms & Conditions</a>.</div>
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
