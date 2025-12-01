import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import API from '../api/api';
import getFullUrl from '../utils/getFullUrl';

export default function ProviderProfile() {
  const { id } = useParams();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const res = await API.get(`/api/services/provider/${id}`);
        setServices(res.data || []);
      } catch (e) {
        console.error('Failed to load provider services', e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <div className="p-6">Loading provider...</div>;
  if (!services.length) return <div className="p-6">Provider not found or has no services.</div>;

  const provider = services[0].provider;
  const photo = getFullUrl(provider.profilePhoto || '/images/profile-placeholder.png');

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded shadow p-6 flex gap-6">
        <img src={photo} alt={provider.name} className="w-32 h-32 object-cover rounded-full" />
        <div>
          <h2 className="text-2xl font-bold">{provider.name}</h2>
          <div className="text-sm text-gray-600">{provider.email}</div>
          <div className="mt-4">
            <h3 className="font-semibold">Services</h3>
            <ul className="mt-2 space-y-2">
              {services.map(s => (
                <li key={s._id} className="border rounded p-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold">{s.title || s.name}</div>
                      <div className="text-sm text-gray-500">{s.category}</div>
                    </div>
                    <div className="font-semibold">₹{s.price ?? s.rate ?? 0}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
