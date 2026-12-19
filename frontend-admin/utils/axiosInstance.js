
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
    console.warn("[axiosInstance] Could not get Clerk token:", err?.message);
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    if ((status === 401 || status === 403) && typeof window !== "undefined") {
      try {
        localStorage.removeItem("adminInfo");
      } catch {}
      const { pathname } = window.location;
      if (!pathname.startsWith("/auth/")) {
        window.location.replace(`/auth/login?reason=${status === 401 ? "expired" : "forbidden"}`);
      }
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
