// src/components/Auth/Login.js
import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

const Login = () => {
  const { login } = useAuth();
  const [role, setRole] = useState('user'); // user / professional
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    setLoading(true);

    try {
      // Call login function from AuthContext
      const user = await login(email, password, role);

      // Redirect based on actual returned user role (authoritative)
      if (user && user.role === 'professional') {
        navigate('/provider'); // professional dashboard
      } else {
        navigate('/'); // user homepage
      }
    } catch (error) {
      setErr(error.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-purple-500 to-indigo-600">
      <form onSubmit={handleSubmit} className="bg-white bg-opacity-90 rounded-2xl p-10 shadow-xl w-full max-w-md space-y-6">
        <h2 className="text-3xl font-bold text-center">Login</h2>

        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="w-full p-3 rounded-lg border"
        >
          <option value="user">User</option>
          <option value="professional">Professional</option>
        </select>

        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="Email"
          className="w-full p-3 rounded-lg border"
        />

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          placeholder="Password"
          className="w-full p-3 rounded-lg border"
        />

        {err && <div className="text-red-600">{err}</div>}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-purple-700 text-white rounded-lg"
        >
          {loading ? 'Signing in...' : 'Login'}
        </button>

        <div className="text-center text-sm text-gray-600">
          Don't have an account? <Link to="/register" className="text-indigo-600">Register</Link>
        </div>
      </form>
    </div>
  );
};

export default Login;
