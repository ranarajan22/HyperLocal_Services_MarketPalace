// src/pages/Checkout.jsx
import React, { useEffect, useState, useRef } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { useCart } from '../context/CartContext';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../api/api';
import Navbar from '../components/Layout/Navbar';
import Footer from '../components/Layout/Footer';
import formatPrice from '../utils/formatPrice';

function CheckoutForm({ clientSecret, orderId, total, cartDispatch }) {
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(false);
  const [isElementReady, setIsElementReady] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const submittingRef = useRef(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Prevent double-submit synchronously using a ref
    if (submittingRef.current) return;
    submittingRef.current = true;

    if (!stripe || !elements) {
      setErrorMessage('Payment form is not ready. Please wait.');
      submittingRef.current = false;
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      // Call elements.submit() immediately to validate the Payment Element
      // This must happen before calling stripe.confirmPayment()
      const { error: submitError } = await elements.submit();
      if (submitError) {
        setErrorMessage(submitError.message || 'Form validation failed');
        setIsLoading(false);
        return;
      }

      const result = await stripe.confirmPayment({
        elements,
        clientSecret,
        confirmParams: {
          // After payment / 3DS flow, redirect users to their order history
          return_url: `${window.location.origin}/orders?orderId=${orderId}`,
        },
        redirect: 'if_required',
      });

      if (result.error) {
        setErrorMessage(result.error.message || 'Payment failed');
        setIsLoading(false);
        submittingRef.current = false;
      } else {
        // Clear cart and redirect to order history
        try {
          if (typeof cartDispatch === 'function') cartDispatch({ type: 'CLEAR' });
        } catch (e) {
          // ignore
        }
        setSuccessMessage('Payment successful! Redirecting to orders...');
        setTimeout(() => {
          // reset ref before navigation just in case
          submittingRef.current = false;
          navigate(`/orders`);
        }, 1000);
      }
    } catch (err) {
      console.error('Payment error:', err);
      setErrorMessage(err.message || 'An unexpected error occurred');
      setIsLoading(false);
      submittingRef.current = false;
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement
        onReady={() => setIsElementReady(true)}
        onChange={(e) => {
          if (e?.error) setErrorMessage(e.error.message);
          else setErrorMessage(null);
        }}
      />

      {errorMessage && (
        <div className="p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="p-4 bg-green-100 border border-green-400 text-green-700 rounded">
          {successMessage}
        </div>
      )}

      <button
        type="submit"
        disabled={isLoading || !stripe || !isElementReady}
        className={`w-full py-3 rounded font-semibold text-white ${
          isLoading || !stripe || !isElementReady
            ? 'bg-gray-400 cursor-not-allowed'
            : 'bg-purple-700 hover:bg-purple-800'
        }`}
      >
        {isLoading ? 'Processing payment...' : `Pay ${formatPrice(total)}`}
      </button>
    </form>
  );
}

export default function Checkout() {
  const [cart, cartDispatch] = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [clientSecret, setClientSecret] = useState(null);
  const [orderId, setOrderId] = useState(null);
  const [error, setError] = useState(null);

  const publishable = process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY;
  const [stripePromise, setStripePromise] = useState(null);

  // Load Stripe
  useEffect(() => {
    if (publishable) {
      // loadStripe can fail if the browser blocks third-party storage (tracking protection).
      // Use an async IIFE to catch errors and show a helpful message.
      (async () => {
        try {
          const stripeObj = await loadStripe(publishable);
          setStripePromise(stripeObj);
        } catch (e) {
          console.error('Failed to load Stripe.js', e);
          setError(
            'Unable to initialize Stripe. Try disabling browser tracking protection or use Chrome/allow third-party cookies.'
          );
        }
      })();
    } else {
      console.warn('Missing REACT_APP_STRIPE_PUBLISHABLE_KEY');
      setError('Stripe is not configured. Contact support.');
    }
  }, [publishable]);

  // Redirect if not logged in
  useEffect(() => {
    if (!user) {
      navigate('/login?redirect=/checkout');
    }
  }, [user, navigate]);

  // Create payment intent
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [creatingPayment, setCreatingPayment] = useState(false);

  async function startPayment() {
    if (!cart?.items?.length) {
      setError('Your cart is empty');
      return;
    }

    try {
      setCreatingPayment(true);
      setError(null);

      // Map cart items to order items with provider info
      const items = cart.items.map((i) => {
        // Extract provider ID - can be from provider._id or provider (string ID)
        const provider = i.service?.provider;
        const providerId = typeof provider === 'object' ? provider?._id : provider;
        
        return {
          serviceId: i.service._id,
          quantity: i.quantity,
          price: i.service.price,
          providerId: providerId, // Capture provider ID from service
          serviceName: i.service.title // Capture service name
        };
      });

      // Get service names and address
      const serviceName = items[0]?.serviceName || 'Service';
      const address = localStorage.getItem('cartAddress') || 'Gunupur, Odisha';

      const res = await API.post('/api/payments/create-payment-intent', { 
        items,
        serviceName,
        userAddress: address
      });
      setClientSecret(res.data.clientSecret);
      setOrderId(res.data.orderId);
      setShowPaymentForm(true);
      setCreatingPayment(false);
    } catch (err) {
      console.error('Failed to create payment intent:', err);
      setError(err.response?.data?.message || 'Failed to initialize payment');
      setCreatingPayment(false);
    }
  }

  // Calculate totals
  const subtotal = (cart.items || []).reduce(
    (s, it) => s + (it.service?.price || 0) * (it.quantity || 1),
    0
  );
  const taxRate = 0.18;
  const tax = Math.round(subtotal * taxRate);
  const serviceFee = Math.round(subtotal * 0.03);
  const total = subtotal + tax + serviceFee;

  // Handle empty cart
  if (!cart?.items?.length) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar />
        <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-10">
          <div className="bg-white rounded shadow p-8 text-center">
            <h2 className="text-2xl font-semibold mb-4">Your cart is empty</h2>
            <button
              onClick={() => navigate('/services')}
              className="px-6 py-2 bg-purple-700 text-white rounded"
            >
              Continue Shopping
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-10">
        <h1 className="text-3xl font-bold mb-8">Checkout</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Order Items */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Order Summary</h2>

              <div className="space-y-4 mb-6">
                {(cart.items || []).map((item) => (
                  <div
                    key={item.service._id}
                    className="flex gap-4 border-b pb-4 last:border-b-0"
                  >
                    <img
                      src={item.service.imageUrl || '/images/service-placeholder.png'}
                      alt={item.service.title}
                      className="w-24 h-20 object-cover rounded"
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold">{item.service.title}</h3>
                      <p className="text-sm text-gray-600">
                        {item.quantity} x {formatPrice(item.service.price)}
                      </p>
                    </div>
                    <div className="font-semibold">
                      {formatPrice(item.service.price * item.quantity)}
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={() => navigate('/services')}
                className="text-purple-700 hover:underline text-sm"
              >
                ← Continue Shopping
              </button>
            </div>
          </div>

          {/* Payment Form and Summary */}
          <div>
            {/* Price Summary */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-lg font-semibold mb-4">Price Details</h2>

              <div className="space-y-2 text-sm mb-4">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax (18%)</span>
                  <span>{formatPrice(tax)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Service Fee (3%)</span>
                  <span>{formatPrice(serviceFee)}</span>
                </div>
                <hr className="my-2" />
                <div className="flex justify-between font-bold text-base">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </div>
            </div>

            {/* Payment Form */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold mb-4">Payment Method</h2>

              {!publishable ? (
                <div className="p-4 bg-red-100 text-red-700 rounded">
                  Stripe is not configured. Please try again later.
                </div>
              ) : error ? (
                <div className="p-4 bg-red-100 border border-red-400 text-red-700 rounded">
                  {error}
                </div>
              ) : (
                <>
                  {!showPaymentForm ? (
                    <div className="space-y-3">
                      <div className="text-sm text-gray-600">Ready to pay {formatPrice(total)}.</div>
                      <button 
                        onClick={startPayment} 
                        disabled={creatingPayment}
                        className="w-full px-4 py-3 bg-indigo-600 text-white rounded-md disabled:bg-gray-400 disabled:cursor-not-allowed"
                      >
                        {creatingPayment ? 'Preparing payment...' : 'Proceed to Payment'}
                      </button>
                      <div className="text-xs text-gray-500">Payment will be started on clicking the button above.</div>
                    </div>
                  ) : clientSecret && stripePromise ? (
                    <Elements stripe={stripePromise} options={{ clientSecret }}>
                      <CheckoutForm clientSecret={clientSecret} orderId={orderId} total={total} cartDispatch={cartDispatch} />
                    </Elements>
                  ) : (
                    <div className="p-4 bg-yellow-100 text-yellow-700 rounded">Loading payment form...</div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
