import React from 'react';
import { useAuth } from '../context/AuthContext';
import getFullUrl from '../utils/getFullUrl';

export default function Profile() {
  const { user } = useAuth();

  if (!user) return <div className="p-6">You must be logged in to view profile.</div>;

  const photo = getFullUrl(user.profilePhoto || user.profilePhotoUrl || '/images/profile-placeholder.png');

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded shadow p-6 flex gap-6">
        <img src={photo} alt={user.name} className="w-28 h-28 object-cover rounded-full" />
        <div>
          <h2 className="text-2xl font-bold">{user.name}</h2>
          <div className="text-sm text-gray-600">{user.email}</div>
          <div className="mt-4">
            <div><strong>Role:</strong> {user.role}</div>
            {user.phone && <div><strong>Phone:</strong> {user.phone}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
