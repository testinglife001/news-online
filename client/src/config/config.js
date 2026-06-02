const base_url =
  import.meta.env.MODE === "production"
    ? import.meta.env.VITE_API_URL_PROD || import.meta.env.VITE_API_URL || ""
    : import.meta.env.VITE_API_URL || "http://localhost:8000";

export { base_url };
