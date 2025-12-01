// frontend/src/pages/ServiceDetails.jsx
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../api/api';
import { useCart } from '../context/CartContext';

export default function ServiceDetails(){
  const { id } = useParams();
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);
  const [, dispatch] = useCart();
  const nav = useNavigate();

  useEffect(()=>{
    let mounted = true;
    const fetchService = async () => {
      try {
        setLoading(true);
        const res = await API.get(`/api/services/${id}`);
        if (mounted) setService(res.data);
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

  const addToCart = () => {
    dispatch({ type: 'ADD', item: { service, quantity: 1 } });
    nav('/cart');
  };

  if (loading) return <div>Loading service...</div>;
  if (err) return <div style={{color:'red'}}>{err}</div>;
  if (!service) return <div>Service not found</div>;

  return (
    <div>
      <h3>{service.title}</h3>
      {service.imageUrl && <img src={service.imageUrl} alt={service.title} style={{maxWidth:400}} />}
      <p>{service.description}</p>
      <h4>₹{service.price}</h4>
      <button onClick={addToCart}>Add to cart</button>
    </div>
  );
}
