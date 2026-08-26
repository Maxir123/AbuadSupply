
import axios from "axios";

const axiosInstance = axios.create({
  baseURL: "",              // <- rely on Next.js rewrites
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

// Attach the Clerk session token as a Bearer header on every request.
// window.Clerk is available after ClerkProvider mounts (SSR-safe guard included).
axiosInstance.interceptors.request.use(async (config) => {
  try {
    if (typeof window !== "undefined" && window.Clerk?.session) {
      const token = await window.Clerk.session.getToken();
      if (token) {
        config.headers = config.headers || {};
        config.headers["Authorization"] = `Bearer ${token}`;
      }
    }
  } catch (err) {
    // If Clerk isn't ready yet, proceed without the header —
    // the request will 401 and the caller's error path handles it.
    console.warn("[axiosInstance] Could not get Clerk token:", err?.message);
  }
  return config;
});

export default axiosInstance;
