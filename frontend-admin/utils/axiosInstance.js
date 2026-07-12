
import axios from "axios";

const axiosInstance = axios.create({
  baseURL: "",              // <- rely on Next.js rewrites
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

axiosInstance.interceptors.request.use(async (config) => {
  if (typeof window !== "undefined" && window.Clerk && window.Clerk.session) {
    try {
      const token = await window.Clerk.session.getToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (err) {
      console.error("Clerk token error:", err);
    }
  }
  return config;
});

export default axiosInstance;
