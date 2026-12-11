import axios from "axios";

// One shared Axios object. Every request uses the server address from .env
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Before each request, attach the saved login token (if there is one)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;