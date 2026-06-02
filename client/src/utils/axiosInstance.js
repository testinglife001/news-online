// src/utils/axiosInstance.js
import axios from "axios";
import { base_url } from "../config/config";

const instance = axios.create({
  baseURL: base_url,
});

instance.interceptors.request.use((config) => {
  const token = localStorage.getItem("newsToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default instance;
