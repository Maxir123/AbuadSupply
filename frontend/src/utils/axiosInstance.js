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
  if (typeof window !== "undefined" && window.Clerk?.session) {
    try {
      const token = await window.Clerk.session.getToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.warn("Failed to get Clerk token", error);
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

    if ((status === 401 || status === 403) && !isSubscriptionError && typeof window !== "undefined") {
      if (isVendorApi(url)) {
        try { localStorage.removeItem("vendorInfo"); } catch {}
        try { sessionStorage.removeItem("vendorInfo"); } catch {}
        const { pathname, search, hash } = window.location;
        if (!pathname.startsWith("/vendor/login") && !pathname.startsWith("/vendor/register")) {
          if (isVendorNotFound) {
            window.location.replace(`/vendor/register?reason=not-vendor`);
          } else {
            const next = encodeURIComponent(pathname + search + hash);
            window.location.replace(`/vendor/login?reason=expired&next=${next}`);
          }
        }
      } else if (status === 401 && url.includes("/api/")) {
        const { pathname } = window.location;
        if (pathname.startsWith("/user/") && !pathname.startsWith("/user/login") && !pathname.startsWith("/user/register")) {
          window.location.replace(`/user/login?reason=expired`);
        }
      }
    }
    return Promise.reject(err);
  }
);

export default axiosInstance;
