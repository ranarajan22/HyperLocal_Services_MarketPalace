import axios from "axios";

const API = process.env.REACT_APP_API_URL || "http://localhost:5000";

// login API call
export const login = async (email, password, role, aadhaar) => {
  const response = await axios.post(`${API}/api/auth/login`, {
    email,
    password,
    role,
    aadhaar,
  });

  // Save JWT token
  if (response.data?.token) {
    localStorage.setItem("token", response.data.token);
  }

  return response.data;
};
