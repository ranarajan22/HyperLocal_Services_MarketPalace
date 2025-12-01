// src/context/AuthContext.jsx
import React, { createContext, useContext, useEffect, useState } from "react";
import API from "../api/api";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  // load user from localStorage (if any)
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem("user");
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  });

  // keep token in localStorage for API interceptor
  useEffect(() => {
    if (user) localStorage.setItem("user", JSON.stringify(user));
    else localStorage.removeItem("user");
  }, [user]);

  // login: accepts email, password, role (optional) and returns user
  const login = async (email, password, role = undefined, aadhaar = undefined) => {
    try {
      // build payload
      const payload = { email, password };
      if (role) payload.role = role;
      if (aadhaar) payload.aadhaar = aadhaar;

      const res = await API.post("/api/auth/login", payload);
      const { token, user: userData } = res.data;

      if (token) localStorage.setItem("token", token);
      setUser(userData);
      return userData;
    } catch (err) {
      // rethrow so caller can show message
      throw err;
    }
  };

  // register: accepts either plain object or FormData (for professional)
  const register = async (payload) => {
    try {
      // detect FormData
      const isFormData = payload instanceof FormData;
      const config = isFormData
        ? { headers: { "Content-Type": "multipart/form-data" } }
        : {};

      const res = await API.post("/api/auth/register", payload, config);
      const { token, user: userData } = res.data;

      if (token) localStorage.setItem("token", token);
      setUser(userData);
      return userData;
    } catch (err) {
      throw err;
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// hook
export const useAuth = () => useContext(AuthContext);

export default AuthContext;
