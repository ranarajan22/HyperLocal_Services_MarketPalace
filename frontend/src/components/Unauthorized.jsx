// src/components/Unauthorized.jsx
import React from "react";
import { Link } from "react-router-dom";

export default function Unauthorized() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="bg-white p-8 rounded shadow text-center max-w-md">
        <h2 className="text-2xl font-semibold mb-2">Access denied</h2>
        <p className="text-gray-600 mb-6">You don't have permission to view this page.</p>
        <div className="flex justify-center gap-3">
          <Link to="/" className="px-4 py-2 bg-indigo-600 text-white rounded">Go home</Link>
          <Link to="/chat" className="px-4 py-2 border rounded">Contact support</Link>
        </div>
      </div>
    </div>
  );
}
