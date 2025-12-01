import React from 'react';
import { Link } from 'react-router-dom';
import getFullUrl from '../../utils/getFullUrl';

const ServiceCard = ({ service }) => {
    const img = service.imageUrl || service.image || '/images/service-placeholder.png';
    const src = getFullUrl(img);

    return (
        <div className="border rounded-lg p-4 shadow hover:shadow-lg flex gap-4">
            <img src={src} alt={service.title || service.name} className="w-24 h-20 object-cover rounded" />
            <div className="flex-1">
              <h3 className="text-lg font-bold">{service.title || service.name}</h3>
              <p className="text-sm text-gray-600 mt-1 line-clamp-2">{service.description}</p>
              <div className="mt-3 flex items-center gap-2">
                <Link to={`/service/${service._id || service.id}`} className="px-3 py-1 bg-indigo-600 text-white rounded text-sm">View</Link>
                <Link to={`/provider/profile/${service.provider?._id || service.provider}`} className="px-3 py-1 border rounded text-sm">Provider</Link>
                <Link to={`/service/${service._id || service.id}`} className="ml-auto font-semibold">₹{service.price ?? service.rate ?? 0}</Link>
              </div>
            </div>
        </div>
    );
};

export default ServiceCard;
