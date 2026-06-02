// 📁 src/config/axiosConfig.js
import axios from "axios";

// 🔹 Determine base URL based on environment
const MODE = import.meta.env.MODE || "development";
const RAW_BASE_URL =
  MODE === "production"
    ? import.meta.env.VITE_API_URL_PROD || ""
    : import.meta.env.VITE_API_URL || "http://localhost:8000";

const ensureApiPrefix = (url) => {
  if (!url) return "/api";
  const cleaned = url.replace(/\/+$/, "");
  return cleaned.endsWith("/api") ? cleaned : `${cleaned}/api`;
};

const BASE_URL = ensureApiPrefix(RAW_BASE_URL);

// 🔹 Create axios instance
const axiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// 🔹 Request interceptor to attach JWT token
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("newsToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default axiosInstance;
export { BASE_URL };
