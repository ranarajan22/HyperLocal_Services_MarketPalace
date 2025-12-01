import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../api/api';
import { useCart } from '../context/CartContext';
import getFullUrl from '../utils/getFullUrl';

export default function ServicePage() {
  const { id } = useParams();
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const navigate = useNavigate();

  // cart context -> [state, dispatch]
  const cartHook = useCart();
  const [cartState, cartDispatch] = Array.isArray(cartHook) ? cartHook : [{ items: [] }, () => {}];

  useEffect(() => {
    let mounted = true;
    const fetchService = async () => {
      try {
        setLoading(true);
        const res = await API.get(`/api/services/${id}`);
        if (mounted) {
          setService(res.data);
          setErr(null);
        }
      } catch (error) {
        console.error(error);
        if (mounted) setErr(error.response?.data?.message || 'Failed to load service');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchService();
    return () => { mounted = false; };
  }, [id]);

  const increase = () => setQty(q => Math.min(99, q + 1));
  const decrease = () => setQty(q => Math.max(1, q - 1));

  const handleAddToCart = () => {
    if (!service) return;
    // Add structure expected by CartContext: { service, quantity }
    cartDispatch({ type: 'ADD', item: { service, quantity: qty } });
    setAdded(true);
    // reset temporary UI after a second
    setTimeout(() => setAdded(false), 1400);
  };

  if (loading) return <div style={{ padding: 20 }}>Loading service...</div>;
  if (err) return <div style={{ padding: 20, color: 'red' }}>{err}</div>;
  if (!service) return <div style={{ padding: 20 }}>Service not found</div>;

  // Debug log to check what imageUrl we're getting from API
  const rawImageUrl = service.imageUrl || service.image || '/images/service-placeholder.png';
  console.debug('Service data:', { id: service._id, title: service.title, rawImageUrl });
  const imageSrc = getFullUrl(rawImageUrl);
  console.debug('Resolved image URL:', imageSrc);

  return (
    <div style={{ maxWidth: 1000, margin: '16px auto', padding: 12 }}>
      <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>
        <div style={{ flex: '0 0 360px' }}>
          <img 
            src={imageSrc} 
            alt={service.title || 'Service'} 
            style={{ width: '100%', height: 240, borderRadius: 8, objectFit: 'cover', background: '#f3f3f3' }}
            onError={(e) => {
              console.warn('Image failed to load from:', imageSrc);
              // Replace with a placeholder div on error
              e.target.style.display = 'none';
              const placeholder = document.createElement('div');
              placeholder.style.cssText = 'width: 100%; height: 240px; background: #f3f3f3; display: flex; align-items: center; justify-content: center; border-radius: 8px;';
              placeholder.innerHTML = '<span style="color: #999; font-size: 14px;">Image not available</span>';
              e.target.parentElement.appendChild(placeholder);
            }}
          />
        </div>

        <div style={{ flex: 1 }}>
          <h2 style={{ margin: 0 }}>{service.title || service.name}</h2>
          <p style={{ marginTop: 6, color: '#666' }}>{service.category || 'General'}</p>

          <div style={{ marginTop: 12, display: 'flex', gap: 12, alignItems: 'center' }}>
            <strong style={{ fontSize: 22 }}>₹{service.price ?? 0}</strong>

            <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
              <div style={{ fontSize: 14, color: '#444' }}>
                Provider: {service.provider?.name || service.provider?.businessName || 'Unknown'}
              </div>
              {service.provider?.businessName && <div style={{ fontSize: 13, color: '#666' }}>{service.provider.businessName}</div>}
            </div>
          </div>

          <p style={{ marginTop: 16, lineHeight: 1.6 }}>{service.description || 'No description available.'}</p>

          {/* Quantity + Add to cart */}
          <div style={{ marginTop: 18, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #ddd', borderRadius: 8 }}>
              <button onClick={decrease} style={{ padding: '8px 12px', border: 'none', background: 'transparent', cursor: 'pointer' }}>−</button>
              <div style={{ padding: '8px 16px', minWidth: 48, textAlign: 'center' }}>{qty}</div>
              <button onClick={increase} style={{ padding: '8px 12px', border: 'none', background: 'transparent', cursor: 'pointer' }}>+</button>
            </div>

            <button
              onClick={handleAddToCart}
              style={{
                background: '#6b21a8',
                color: 'white',
                padding: '10px 18px',
                borderRadius: 8,
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(107,33,168,0.18)'
              }}
            >
              Add to cart
            </button>

            <button
              onClick={() => navigate('/cart')}
              style={{
                background: '#fff',
                color: '#333',
                padding: '10px 14px',
                borderRadius: 8,
                border: '1px solid #ddd',
                cursor: 'pointer'
              }}
            >
              Go to cart
            </button>

            {added && <span style={{ marginLeft: 12, color: 'green' }}>Added ✓</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
