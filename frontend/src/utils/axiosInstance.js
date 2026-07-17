// utils/axiosInstance.js
import axios from "axios";

const axiosInstance = axios.create({
  baseURL: "",
  withCredentials: true,
  headers: { 
    "Content-Type": "application/json",
    "Cache-Control": "no-cache",
  },
});

const isVendorApi = (url = "") => url.includes("/api/vendors");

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

axiosInstance.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err?.response?.status;
    const url = err?.config?.url || "";
    
    // Check if it's a 403 due to subscription requirements
    const errorMsg = err?.response?.data?.error || "";
    const isSubscriptionError = status === 403 && errorMsg.toLowerCase().includes("subscription");
    const isVendorNotFound = status === 401 && errorMsg === "Vendor not found or session expired.";

    if ((status === 401 || status === 403) && !isSubscriptionError && isVendorApi(url) && typeof window !== "undefined") {
      try { localStorage.removeItem("vendorInfo"); } catch {}
      try { sessionStorage.removeItem("vendorInfo"); } catch {}
      const { pathname, search, hash } = window.location;
      
      // Prevent loop: If we're already on login/register, don't redirect again
      if (!pathname.startsWith("/vendor/login") && !pathname.startsWith("/vendor/register")) {
        if (isVendorNotFound) {
          window.location.replace(`/vendor/register?reason=not-vendor`);
        } else {
          const next = encodeURIComponent(pathname + search + hash);
          window.location.replace(`/vendor/login?reason=expired&next=${next}`);
        }
      }
    }
    return Promise.reject(err);
  }
);

export default axiosInstance;
