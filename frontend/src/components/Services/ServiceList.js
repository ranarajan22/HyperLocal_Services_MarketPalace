import React, { useEffect, useState } from 'react';
import axios from 'axios';
import ServiceCard from './ServiceCard';

const ServiceList = () => {
    const [services, setServices] = useState([]);

    useEffect(() => {
        const fetchServices = async () => {
            try {
                const response = await axios.get('/api/services');
                setServices(response.data);
            } catch (error) {
                console.error('Error fetching services:', error);
            }
        };
        fetchServices();
    }, []);

    return (
        <div>
            <h2 className="text-2xl font-bold mb-4">Available Services</h2>
            <div className="grid md:grid-cols-2 gap-4">
                {services.length > 0 ? (
                    services.map(service => (
                        <ServiceCard key={service._id} service={service} />
                    ))
                ) : (
                    <div className="p-4 bg-white rounded">No services available</div>
                )}
            </div>
        </div>
    );
};

export default ServiceList;
