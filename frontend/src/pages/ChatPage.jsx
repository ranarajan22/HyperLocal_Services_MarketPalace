// src/pages/CartPage.jsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import formatPrice from '../utils/formatPrice';

export default function CartPage() {
  const cartHook = useCart();
  // defensive in case hook is not provided properly
  const [state = { items: [] }, dispatch = () => {}] = Array.isArray(cartHook) ? cartHook : [{ items: [] }, () => {}];

  const navigate = useNavigate();
  const { user } = useAuth();

  // calculate totals
  const subtotal = (state.items || []).reduce((s, it) => s + ((it.service?.price || 0) * (it.quantity || 1)), 0);
  const taxRate = 0.18; // 18% example
  const tax = Math.round(subtotal * taxRate);
  const serviceFee = Math.round(subtotal * 0.03); // example platform fee 3%
  const total = subtotal + tax + serviceFee;

  const handleIncrease = (id) => dispatch({ type: 'INCREASE', id });
  const handleDecrease = (id) => dispatch({ type: 'DECREASE', id });
  const handleRemove = (id) => dispatch({ type: 'REMOVE', id });
  const handleUpdateQty = (id, qty) => {
    const n = Number(qty) || 1;
    dispatch({ type: 'UPDATE_QTY', id, quantity: Math.max(1, Math.floor(n)) });
  };
  const handleClear = () => dispatch({ type: 'CLEAR' });

  const handleProceed = () => {
    if (!state.items || state.items.length === 0) return;
    if (!user) {
      // ask user to login first
      navigate('/login');
      return;
    }
    navigate('/checkout');
  };

  return (
    <div style={{ maxWidth: 1100, margin: '20px auto', padding: 12 }}>
      <h2>Your Cart</h2>

      {(!state.items || state.items.length === 0) ? (
        <div style={{ padding: 24, border: '1px dashed #ddd', borderRadius: 8 }}>Your cart is empty.</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 18 }}>
          <div>
            {state.items.map(it => (
              <div key={it.service._id} style={{ display: 'flex', gap: 12, borderBottom: '1px solid #f0f0f0', padding: '12px 0', alignItems: 'center' }}>
                <div style={{ width: 120, height: 80, flex: '0 0 120px' }}>
                  <img src={it.service.imageUrl || 'https://via.placeholder.com/160x90?text=Service'} alt={it.service.title} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 6 }} />
                </div>

                <div style={{ flex: 1 }}>
                  <h4 style={{ margin: 0 }}>{it.service.title}</h4>
                  <div style={{ color: '#666', fontSize: 13 }}>{it.service.description?.slice(0, 80)}</div>

                  <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #ddd', borderRadius: 6 }}>
                      <button onClick={() => handleDecrease(it.service._id)} style={{ padding: '6px 10px', background: 'transparent', border: 'none', cursor: 'pointer' }}>−</button>
                      <input
                        aria-label="Quantity"
                        value={it.quantity}
                        onChange={(e) => handleUpdateQty(it.service._id, e.target.value)}
                        style={{ width: 48, textAlign: 'center', border: 'none', outline: 'none' }}
                      />
                      <button onClick={() => handleIncrease(it.service._id)} style={{ padding: '6px 10px', background: 'transparent', border: 'none', cursor: 'pointer' }}>+</button>
                    </div>

                    <div style={{ marginLeft: 12 }}>
                      <strong>{formatPrice(it.service.price)}</strong>
                      <div style={{ fontSize: 13, color: '#666' }}>each</div>
                    </div>

                    <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                      <div style={{ fontWeight: 600 }}>{formatPrice((it.service.price || 0) * (it.quantity || 1))}</div>
                      <button onClick={() => handleRemove(it.service._id)} style={{ marginTop: 6, color: '#c00', background: 'transparent', border: 'none', cursor: 'pointer' }}>Remove</button>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            <div style={{ marginTop: 12 }}>
              <button onClick={handleClear} style={{ background: '#fff', border: '1px solid #ddd', padding: '8px 12px', borderRadius: 8, cursor: 'pointer' }}>Clear cart</button>
            </div>
          </div>

          <aside style={{ border: '1px solid #f0f0f0', padding: 16, borderRadius: 8, height: 'fit-content' }}>
            <h3>Summary</h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
              <div>Subtotal</div>
              <div>{formatPrice(subtotal)}</div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
              <div>Tax (18%)</div>
              <div>{formatPrice(tax)}</div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
              <div>Service fee</div>
              <div>{formatPrice(serviceFee)}</div>
            </div>
            <hr />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, padding: '8px 0' }}>
              <div>Total</div>
              <div>{formatPrice(total)}</div>
            </div>

            <div style={{ marginTop: 12 }}>
              <button onClick={handleProceed} style={{ width: '100%', padding: '10px 12px', background: '#6b21a8', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
                {user ? 'Proceed to Checkout' : 'Sign in to Checkout'}
              </button>
            </div>

            <div style={{ marginTop: 8 }}>
              <button onClick={() => navigate('/services')} style={{ width: '100%', padding: '8px 12px', background: '#fff', border: '1px solid #ddd', borderRadius: 8, cursor: 'pointer' }}>
                Continue shopping
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
