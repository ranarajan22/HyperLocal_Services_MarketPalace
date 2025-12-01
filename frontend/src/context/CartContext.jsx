// src/context/CartContext.jsx
import React, { createContext, useContext, useEffect, useReducer } from 'react';

const CartState = createContext();
const CartDispatch = createContext();

const initial = { items: [] };

function reducer(state, action) {
  // Defensive: ensure items is always an array
  const curItems = Array.isArray(state?.items) ? state.items : [];

  switch (action.type) {
    case 'ADD': {
      const item = action.item; // { service, quantity }
      const idx = curItems.findIndex(i => i.service._id === item.service._id);
      if (idx !== -1) {
        const items = [...curItems];
        items[idx] = { ...items[idx], quantity: (items[idx].quantity || 0) + (item.quantity || 1) };
        return { items };
      }
      return { items: [...curItems, { service: item.service, quantity: item.quantity || 1 }] };
    }

    case 'REMOVE': {
      const items = curItems.filter(i => i.service._id !== action.id);
      return { items };
    }

    case 'INCREASE': {
      const items = curItems.map(i => i.service._id === action.id ? { ...i, quantity: (i.quantity || 1) + 1 } : i);
      return { items };
    }

    case 'DECREASE': {
      const items = curItems.map(i => {
        if (i.service._id === action.id) {
          const q = Math.max(1, (i.quantity || 1) - 1);
          return { ...i, quantity: q };
        }
        return i;
      });
      return { items };
    }

    case 'UPDATE_QTY': {
      const items = curItems.map(i => i.service._id === action.id ? { ...i, quantity: Math.max(1, Math.floor(action.quantity || 1)) } : i);
      return { items };
    }

    case 'CLEAR':
      return { items: [] };

    default:
      return { items: curItems };
  }
}

export const CartProvider = ({ children }) => {
  const [state, dispatch] = useReducer(
    reducer,
    initial,
    (init) => {
      try {
        const raw = localStorage.getItem('cart');
        if (!raw) return init;
        const parsed = JSON.parse(raw);
        // if the parsed value is an object with items array, keep it
        if (parsed && Array.isArray(parsed.items)) {
          // sanitize items elements
          const sanitizedItems = parsed.items
            .filter(it => it && it.service && it.service._id)
            .map(it => ({ service: it.service, quantity: Number(it.quantity) || 1 }));
          return { items: sanitizedItems };
        }
        // if parsed is an array (old format), convert to expected shape if possible
        if (Array.isArray(parsed)) {
          const sanitizedItems = parsed
            .filter(it => it && it.service && it.service._id)
            .map(it => ({ service: it.service, quantity: Number(it.quantity) || 1 }));
          return { items: sanitizedItems };
        }
        return init;
      } catch (e) {
        // malformed JSON — reset to initial
        return init;
      }
    }
  );

  useEffect(() => {
    try {
      localStorage.setItem('cart', JSON.stringify(state));
    } catch (e) {
      // ignore localStorage write errors
    }
  }, [state]);

  return (
    <CartState.Provider value={state}>
      <CartDispatch.Provider value={dispatch}>{children}</CartDispatch.Provider>
    </CartState.Provider>
  );
};

// Hook that returns [state, dispatch]
export const useCart = () => [useContext(CartState), useContext(CartDispatch)];
