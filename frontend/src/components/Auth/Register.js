// src/components/Auth/Register.js
import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

const Register = () => {
  const { register } = useAuth();
  const [searchParams] = useSearchParams();
  const defaultRole = searchParams.get('role') || 'user';

  const [role, setRole] = useState(defaultRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [expertise, setExpertise] = useState('');
  const [experience, setExperience] = useState('');
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [aadhaarFile, setAadhaarFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    setLoading(true);

    try {
      let newUser;

      if (role === 'professional') {
        // Build FormData for multipart upload
        const formData = new FormData();
        formData.append('role', role);
        formData.append('name', name);
        formData.append('email', email);
        formData.append('password', password);
        if (phone) formData.append('phone', phone);
        if (expertise) formData.append('expertise', expertise);
        if (experience) formData.append('experience', experience);
        if (profilePhoto) formData.append('profilePhoto', profilePhoto);
        if (aadhaarFile) formData.append('aadhaarFile', aadhaarFile);

        newUser = await register(formData);
      } else {
        // Simple JSON registration for regular users
        newUser = await register({ role, name, email, password, phone });
      }

      // Redirect based on role returned from backend
      if (newUser && newUser.role === 'professional') {
        navigate('/provider');
      } else {
        navigate('/');
      }
    } catch (error) {
      console.error('Register error (frontend):', error);
      const serverMsg = error?.response?.data?.message || error?.message || 'Registration failed';
      setErr(serverMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-purple-500 to-indigo-600">
      <form onSubmit={handleSubmit} className="bg-white bg-opacity-90 rounded-2xl p-8 shadow-xl w-full max-w-lg space-y-4">
        <h2 className="text-2xl text-center font-bold">Register</h2>

        <div className="flex justify-center gap-4">
          <label className="flex items-center gap-2">
            <input type="radio" name="role" value="user" checked={role === 'user'} onChange={() => setRole('user')} />
            User
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="role" value="professional" checked={role === 'professional'} onChange={() => setRole('professional')} />
            Professional
          </label>
        </div>

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          placeholder="Full name"
          className="w-full p-3 border rounded"
        />

        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="Email"
          type="email"
          className="w-full p-3 border rounded"
        />

        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          placeholder="Password"
          type="password"
          className="w-full p-3 border rounded"
        />

        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Phone"
          className="w-full p-3 border rounded"
        />

        {role === 'professional' && (
          <>
            <input
              value={expertise}
              onChange={(e) => setExpertise(e.target.value)}
              placeholder="Expertise (e.g. Plumber)"
              className="w-full p-3 border rounded"
            />

            <input
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              placeholder="Years of experience"
              type="number"
              className="w-full p-3 border rounded"
            />

            <div>
              <label className="text-sm block mb-1">Profile photo</label>
              <input type="file" accept="image/*" onChange={(e) => setProfilePhoto(e.target.files[0])} />
            </div>

            <div>
              <label className="text-sm block mb-1">Aadhaar (scan)</label>
              <input type="file" accept=".pdf,image/*" onChange={(e) => setAadhaarFile(e.target.files[0])} />
            </div>
          </>
        )}

        {err && <div className="text-red-600">{err}</div>}

        <div className="flex gap-3">
          <button type="submit" disabled={loading} className="flex-1 py-2 bg-purple-700 text-white rounded">
            {loading ? 'Creating...' : 'Register'}
          </button>
          <Link to="/login" className="px-4 py-2 border rounded">Login</Link>
        </div>
      </form>
    </div>
  );
};

export default Register;
