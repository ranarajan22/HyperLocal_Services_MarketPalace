// src/App.js
import React from "react";
import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";

// Pages
import HomePage from "./pages/HomePage";
import ServicesPage from "./pages/ServicesPage"; // <-- Public service listing
import ServicePage from "./pages/ServicePage";
import ProviderProfile from "./pages/ProviderProfile";
import Profile from "./pages/Profile";
import About from "./pages/About";
import CartPage from "./pages/CartPage";

// Auth Components
import Login from "./components/Auth/Login";
import Register from "./components/Auth/Register";
import ProtectedRoute from "./components/ProtectedRoute";

// Protected pages / provider pages / checkout / chat
import Checkout from "./pages/Checkout";
import ChatPage from "./pages/ChatPage";
import ProviderDashboard from "./pages/ProviderDashboard";
import CreateService from "./pages/CreateService";
import OrderConfirmation from "./pages/OrderConfirmation";
import OrderHistory from "./pages/OrderHistory";
import ServiceProviderDashboard from "./pages/ServiceProviderDashboard";
import ProviderReceivedOrders from "./pages/ProviderReceivedOrders";

function NotFound() {
  return <div style={{ padding: 20 }}>404 — Page not found</div>;
}

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Router>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/service/:id" element={<ServicePage />} />
            <Route path="/about" element={<About />} />
            <Route path="/cart" element={<CartPage />} />

            {/* Authentication */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Provider Routes (Professional Only) */}
            <Route
              path="/provider"
              element={
                <ProtectedRoute requiredRole="professional">
                  <ProviderDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/provider/create"
              element={
                <ProtectedRoute requiredRole="professional">
                  <CreateService />
                </ProtectedRoute>
              }
            />

            <Route
              path="/provider/orders"
              element={
                <ProtectedRoute requiredRole="professional">
                  <ServiceProviderDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/provider/received"
              element={
                <ProtectedRoute requiredRole="professional">
                  <ProviderReceivedOrders />
                </ProtectedRoute>
              }
            />

            <Route
              path="/provider/profile/:id"
              element={
                <ProtectedRoute requiredRole="professional">
                  <ProviderProfile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />

            {/* Logged-in Users */}
            <Route
              path="/checkout"
              element={
                <ProtectedRoute>
                  <Checkout />
                </ProtectedRoute>
              }
            />

            <Route path="/order-confirmation" element={<OrderConfirmation />} />

            <Route
              path="/orders"
              element={
                <ProtectedRoute>
                  <OrderHistory />
                </ProtectedRoute>
              }
            />

            <Route
              path="/chat"
              element={
                <ProtectedRoute>
                  <ChatPage />
                </ProtectedRoute>
              }
            />

            {/* Catch-All */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Router>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
