import { useState } from "react";
import axiosInstance from "../config/axiosConfig";

export default function useImageUpload() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  async function uploadImage(file, fields = {}) {
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const payload = new FormData();
      payload.append("image", file);
      Object.entries(fields).forEach(([key, value]) => {
        if (value != null && value !== "") payload.append(key, value);
      });
      let response;
      try {
        response = await axiosInstance.post("/images/upload", payload, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } catch (primaryError) {
        if (primaryError.response && primaryError.response.status !== 404) throw primaryError;
        response = await axiosInstance.post("/seo-images/upload", payload, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }
      const data = response.data?.data || response.data;
      setResult(data);
      return data;
    } catch (err) {
      const message = err.response?.data?.message || err.message || "Image upload failed.";
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }

  return { uploadImage, loading, error, result };
}
