// src/components/Layout/Navbar.js
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";

export default function Navbar() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  // contexts
  const [cartState] = useCart(); // { items: [...] }
  const { user, logout } = useAuth();

  const cartCount = cartState?.items?.reduce((sum, it) => sum + (it.quantity || 0), 0) || 0;

  const handleSignIn = () => {
    navigate("/login");
  };

  const handleCart = () => {
    navigate("/cart");
  };

  const handleLogout = () => {
    logout();
    navigate("/"); // send to home after logout
  };

  const closeMenuAnd = (cb) => {
    setIsOpen(false);
    if (typeof cb === "function") cb();
  };

  return (
    <nav className="bg-white shadow-md py-3 px-6 sticky top-0 z-50" role="navigation" aria-label="Main navigation">
      <div className="flex justify-between items-center">
        {/* Logo Section */}
        <div className="flex items-center">
          <Link to={user && user.role === 'professional' ? '/provider' : '/'} className="flex items-center">
            <img
              src="https://storage.googleapis.com/workspace-0f70711f-8b4e-4d94-86f1-2a93ccde5887/image/6176a08a-8373-4b07-88c9-cb33b4d2040b.png"
              alt="UrbanPro logo"
              className="mr-2"
              height="40"
              width="40"
            />
            <h1 className="text-xl font-bold text-purple-800">UrbanPro</h1>
          </Link>
        </div>

        {/* Desktop Menu */}
        <div className="hidden md:flex space-x-6 items-center">
          <Link to={user && user.role === 'professional' ? '/provider' : '/'} className="text-gray-600 hover:text-purple-800 transition" aria-label="Home">
            Home
          </Link>

          {/* CHANGED: Services should go to /services */}
          <Link to="/services" className="text-gray-600 hover:text-purple-800 transition" aria-label="Services">
            Services
          </Link>

          {user && user.role !== 'professional' && (
            <Link to="/orders" className="text-gray-600 hover:text-purple-800 transition" aria-label="Orders">
              Orders
            </Link>
          )}

          <a href="#how-it-works" className="text-gray-600 hover:text-purple-800 transition" aria-label="How it works">
            How it Works
          </a>
          <Link to="/about" className="text-gray-600 hover:text-purple-800 transition" aria-label="About">
            About Us
          </Link>
        </div>

        {/* Auth + Cart Buttons */}
        <div className="hidden md:flex items-center space-x-4">
          {user ? (
            <>
              <button
                className="px-3 py-2 text-gray-600 hover:text-purple-800 flex items-center transition"
                onClick={() => navigate('/profile')}
                aria-label="Profile"
              >
                <span className="mr-2">👋</span>
                <span className="font-medium">{user.name || user?.email?.split?.('@')?.[0]}</span>
              </button>

              <button
                className="px-3 py-2 text-gray-600 hover:text-purple-800 flex items-center transition"
                onClick={handleLogout}
                aria-label="Logout"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <button
                className="px-4 py-2 text-gray-600 hover:text-purple-800 flex items-center transition"
                onClick={handleSignIn}
                aria-label="Sign in"
              >
                <span className="mr-1">👤</span> Sign In
              </button>
              <Link
                to="/register"
                className="bg-purple-800 text-white px-4 py-2 rounded-md hover:bg-purple-900 hover:shadow-md transition"
                aria-label="Sign up"
              >
                Sign Up
              </Link>
            </>
          )}

          {/* Cart Button with badge */}
          <button
            className="relative text-2xl hover:text-purple-800 transition"
            onClick={handleCart}
            title="Cart"
            aria-label={`Cart, ${cartCount} items`}
          >
            🛒
            {cartCount > 0 && (
              <span
                className="absolute -top-2 -right-3 bg-red-500 text-white rounded-full text-xs w-5 h-5 flex items-center justify-center"
                aria-hidden="false"
              >
                {cartCount}
              </span>
            )}
          </button>
        </div>

        {/* Mobile Menu Button */}
        <div className="md:hidden flex items-center">
          <button
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? "Close menu" : "Open menu"}
            aria-expanded={isOpen}
            className="p-1"
          >
            {isOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {isOpen && (
        <div className="md:hidden mt-4 space-y-3 flex flex-col">
          <Link
            to="/"
            className="text-gray-600 hover:text-purple-800 transition"
            onClick={() => closeMenuAnd()}
          >
            Home
          </Link>

          {/* CHANGED: mobile Services link to /services */}
          <Link
            to="/services"
            className="text-gray-600 hover:text-purple-800 transition"
            onClick={() => closeMenuAnd()}
          >
            Services
          </Link>

          <a
            href="#how-it-works"
            className="text-gray-600 hover:text-purple-800 transition"
            onClick={() => closeMenuAnd()}
          >
            How it Works
          </a>
          <Link
            to="/about"
            className="text-gray-600 hover:text-purple-800 transition"
            onClick={() => closeMenuAnd()}
          >
            About Us
          </Link>

          {user ? (
            <>
              <button
                className="px-4 py-2 text-gray-600 hover:text-purple-800 flex items-center transition text-left"
                onClick={() => closeMenuAnd(() => navigate('/profile'))}
              >
                <span className="mr-2">👋</span>
                <span>{user.name || user.email}</span>
              </button>

              <button
                className="px-4 py-2 text-gray-600 hover:text-purple-800 flex items-center transition text-left"
                onClick={() => closeMenuAnd(handleLogout)}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <button
                className="px-4 py-2 text-gray-600 hover:text-purple-800 flex items-center transition"
                onClick={() => closeMenuAnd(handleSignIn)}
              >
                <span className="mr-1">👤</span> Sign In
              </button>

              <Link
                to="/register"
                className="bg-purple-800 text-white px-4 py-2 rounded-md hover:bg-purple-900 hover:shadow-md transition text-center"
                onClick={() => closeMenuAnd()}
              >
                Sign Up
              </Link>
            </>
          )}

          {/* Mobile Cart Button */}
          <button
            className="text-2xl hover:text-purple-800 transition text-center"
            onClick={() => closeMenuAnd(handleCart)}
            title="Cart"
            aria-label={`Cart, ${cartCount} items`}
          >
            🛒
            {cartCount > 0 && (
              <span className="ml-1 bg-red-500 text-white rounded-full text-xs w-5 h-5 flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>
          {user && (
            <>
              <Link
                to="/orders"
                className="text-gray-600 hover:text-purple-800 transition text-center"
                onClick={() => closeMenuAnd(() => navigate('/orders'))}
              >
                Orders
              </Link>
              {user.role === 'professional' && (
                <Link
                  to="/provider/orders"
                  className="text-gray-600 hover:text-purple-800 transition text-center"
                  onClick={() => closeMenuAnd(() => navigate('/provider/orders'))}
                >
                  Provider Dashboard
                </Link>
              )}
            </>
          )}
        </div>
      )}
    </nav>
  );
}
