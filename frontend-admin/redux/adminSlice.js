import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "@/utils/axiosInstance";

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────
const isBrowser = () => typeof window !== "undefined";

const authConfig = { withCredentials: true };

const getErrorMessage = (error, fallback = "Request failed") =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;

const getAdminInfoFromStorage = () => {
  if (!isBrowser()) return null;

  try {
    const adminInfo = localStorage.getItem("adminInfo");
    return adminInfo ? JSON.parse(adminInfo) : null;
  } catch {
    return null;
  }
};

const saveAdminInfoToStorage = (admin) => {
  if (!isBrowser() || !admin) return;
  localStorage.setItem("adminInfo", JSON.stringify(admin));
};

const clearAdminInfoFromStorage = () => {
  if (!isBrowser()) return;
  localStorage.removeItem("adminInfo");
};

// ─────────────────────────────────────────────
// Cache/Throttle Helpers
// ─────────────────────────────────────────────
const fetchLocks = {};
const CACHE_DURATION_MS = 10000; // 10 seconds default for dynamic data

const withThrottle = (key, duration = CACHE_DURATION_MS) => {
  return (_, { getState }) => {
    const now = Date.now();
    if (fetchLocks[key] && now - fetchLocks[key] < duration) {
      return false; // Skip fetching
    }
    fetchLocks[key] = now;
    return true;
  };
};

const withStaticCache = (stateKey) => {
  return (_, { getState }) => {
    const state = getState().admin;
    // Skip if we already have static data
    if (state[stateKey] && state[stateKey].length > 0) return false;
    
    // Also apply throttle to prevent concurrent requests during initial load
    const now = Date.now();
    if (fetchLocks[stateKey] && now - fetchLocks[stateKey] < 5000) return false;
    fetchLocks[stateKey] = now;
    return true;
  };
};

// ─────────────────────────────────────────────
// CLERK AUTH SYNC
// ─────────────────────────────────────────────

/**
 * Fetch the admin profile from /api/admin/me.
 * Called automatically after Clerk login in the AdminAuthSync component.
 * Only succeeds if the Clerk user has a matching Admin record in MongoDB.
 */
export const fetchCurrentAdmin = createAsyncThunk(
  "admin/fetchCurrentAdmin",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/admin/me");
      console.log("[fetchCurrentAdmin] Success response:", data);
      if (isBrowser() && data.admin) {
        saveAdminInfoToStorage(data.admin);
      }
      return data.admin;
    } catch (error) {
      console.error("fetchCurrentAdmin failed:", error.response?.data || error.message);
      return rejectWithValue(getErrorMessage(error, "Failed to load admin profile"));
    }
  }
);

// ─────────────────────────────────────────────
// ADMIN AUTH
// ─────────────────────────────────────────────
export const registerAdmin = createAsyncThunk(
  "admin/registerAdmin",
  async (adminData, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(
        "/api/admin/register",
        adminData,
        {
          headers: { "Content-Type": "application/json" },
          ...authConfig,
        }
      );

      if (data?.admin) saveAdminInfoToStorage(data.admin);
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Admin registration failed"));
    }
  }
);

export const loginAdmin = createAsyncThunk(
  "admin/loginAdmin",
  async (adminData, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post("/api/admin/login", adminData, {
        ...authConfig,
      });

      if (data?.admin) saveAdminInfoToStorage(data.admin);
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Login failed"));
    }
  }
);

export const forgotAdminPassword = createAsyncThunk(
  "admin/forgotAdminPassword",
  async (email, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(
        "/api/admin/forgot-password",
        { email },
        { ...authConfig }
      );
      return data.message;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to send reset email")
      );
    }
  }
);

export const resetAdminPassword = createAsyncThunk(
  "admin/resetAdminPassword",
  async ({ token, newPassword, confirmPassword }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(
        "/api/admin/reset-password",
        { token, newPassword, confirmPassword },
        { ...authConfig }
      );
      return data.message;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Password reset failed"));
    }
  }
);

export const logoutAdmin = createAsyncThunk(
  "admin/logoutAdmin",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/admin/logout", {
        ...authConfig,
      });
      clearAdminInfoFromStorage();
      return data?.message || "Logged out successfully";
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Logout failed"));
    }
  }
);

// ─────────────────────────────────────────────
// USERS
// ─────────────────────────────────────────────
export const fetchAllUsers = createAsyncThunk(
  "admin/fetchAllUsers",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/admin/users", {
        ...authConfig,
      });
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to fetch users"));
    }
  }
,
  { condition: withThrottle("fetchAllUsers") }
);

export const updateUser = createAsyncThunk(
  "admin/updateUser",
  async ({ id, updatedUser }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(
        `/api/admin/users/${id}`,
        updatedUser,
        { ...authConfig }
      );
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to update user"));
    }
  }
);

export const deleteUser = createAsyncThunk(
  "admin/deleteUser",
  async (userId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.delete(
        `/api/admin/users/${userId}`,
        { ...authConfig }
      );
      return { userId, message: data?.message || "User deleted" };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to delete user"));
    }
  }
);

export const fetchUserOrders = createAsyncThunk(
  "admin/fetchUserOrders",
  async (userId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(
        `/api/admin/orders/user/${userId}`,
        { ...authConfig }
      );
      return data;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to fetch user orders")
      );
    }
  }
,
  { condition: withThrottle("fetchUserOrders") }
);

// ─────────────────────────────────────────────
// VENDORS
// ─────────────────────────────────────────────


export const fetchVendorApplicationById = createAsyncThunk(
  "admin/fetchVendorApplicationById",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(`/api/vendors/admin/applications/${id}`);
      return data.application;
    } catch (error) {
      return rejectWithValue(
        error.response && error.response.data.error
          ? error.response.data.error
          : error.message
      );
    }
  }
);

export const fetchVendorApplications = createAsyncThunk(
  "admin/fetchVendorApplications",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/vendors/admin/applications", {
        ...authConfig,
      });
      return data.applications || [];
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to fetch vendor applications"));
    }
  },
  { condition: withThrottle("fetchVendorApplications") }
);

export const fetchAllVendors = createAsyncThunk(
  "admin/fetchAllVendors",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/admin/vendors", {
        ...authConfig,
      });
      return data.vendors || [];
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to fetch vendors"));
    }
  }
,
  { condition: withThrottle("fetchAllVendors") }
);

export const fetchVendorById = createAsyncThunk(
  "admin/fetchVendorById",
  async (vendorId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(`/api/admin/vendors/${vendorId}`, {
        ...authConfig,
      });
      return data.vendor;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to fetch vendor"));
    }
  }
,
  { condition: withThrottle("fetchVendorById") }
);

export const updateVendor = createAsyncThunk(
  "admin/updateVendor",
  async ({ id, updatedVendor }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(
        `/api/admin/vendors/${id}`,
        updatedVendor,
        { ...authConfig }
      );
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to update vendor"));
    }
  }
);

export const deleteVendor = createAsyncThunk(
  "admin/deleteVendor",
  async (vendorId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.delete(
        `/api/admin/vendors/${vendorId}`,
        { ...authConfig }
      );
      return { vendorId, message: data?.message || "Vendor deleted" };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to delete vendor"));
    }
  }
);

export const blockVendor = createAsyncThunk(
  "admin/blockVendor",
  async (vendorId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.patch(
        `/api/admin/vendors/${vendorId}/block`,
        {},
        { ...authConfig }
      );
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to block vendor"));
    }
  }
);

export const unblockVendor = createAsyncThunk(
  "admin/unblockVendor",
  async (vendorId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.patch(
        `/api/admin/vendors/${vendorId}/unblock`,
        {},
        { ...authConfig }
      );
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to unblock vendor"));
    }
  }
);

export const approveVendor = createAsyncThunk(
  "admin/approveVendor",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(
        `/api/vendors/admin/applications/${id}/approve`,
        {},
        { ...authConfig }
      );
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to approve vendor"));
    }
  }
);


export const requestVendorMoreInfo = createAsyncThunk(
  "admin/requestVendorMoreInfo",
  async ({ id, reason }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(
        `/api/vendors/admin/applications/${id}/more-info`,
        { reason },
        { ...authConfig }
      );
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to request more info"));
    }
  }
);

export const rejectVendor = createAsyncThunk(
  "admin/rejectVendor",
  async ({ id, reason }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(
        `/api/vendors/admin/applications/${id}/reject`,
        { reason },
        { ...authConfig }
      );
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to reject vendor"));
    }
  }
);

// ─────────────────────────────────────────────
// ORDERS
// ─────────────────────────────────────────────
export const fetchOrders = createAsyncThunk(
  "admin/fetchOrders",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/admin/orders", {
        ...authConfig,
      });
      return data.orders || [];
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to fetch orders"));
    }
  }
,
  { condition: withThrottle("fetchOrders") }
);

export const fetchSingleOrder = createAsyncThunk(
  "admin/fetchSingleOrder",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(`/api/admin/orders/${id}`, {
        ...authConfig,
      });
      return data;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to fetch order details")
      );
    }
  }
,
  { condition: withThrottle("fetchSingleOrder") }
);

export const updateOrderStatus = createAsyncThunk(
  "admin/updateOrderStatus",
  async ({ id, status, subOrderId }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(
        `/api/admin/orders/${id}/status`,
        { status, subOrderId },
        { ...authConfig }
      );
      return data;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to update order status")
      );
    }
  }
);

export const assignOrderDeliveryPerson = createAsyncThunk(
  "admin/assignOrderDeliveryPerson",
  async ({ id, deliveryPersonId, trackingNumber, carrier }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(
        `/api/admin/orders/${id}/assign-delivery`,
        { deliveryPersonId, trackingNumber, carrier },
        { ...authConfig }
      );
      return data;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to assign delivery personnel")
      );
    }
  }
);

export const updateOrder = createAsyncThunk(
  "admin/updateOrder",
  async ({ id, updatedOrder }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(
        `/api/admin/orders/${id}`,
        updatedOrder,
        { ...authConfig }
      );
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to update order"));
    }
  }
);

export const deleteOrder = createAsyncThunk(
  "admin/deleteOrder",
  async ({ id }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.delete(`/api/admin/orders/${id}`, {
        ...authConfig,
      });
      return { id, message: data?.message || "Order deleted" };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to delete order"));
    }
  }
);

// ─────────────────────────────────────────────
// PRODUCTS
// ─────────────────────────────────────────────
export const createProduct = createAsyncThunk(
  "admin/createProduct",
  async (formData, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post("/api/admin/products", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        ...authConfig,
      });
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to create product"));
    }
  }
);

export const fetchAllProducts = createAsyncThunk(
  "admin/fetchAllProducts",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/admin/products", {
        ...authConfig,
      });
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to fetch products"));
    }
  }
,
  { condition: withThrottle("fetchAllProducts") }
);

export const fetchSingleProduct = createAsyncThunk(
  "admin/fetchSingleProduct",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(`/api/admin/products/${id}`, {
        ...authConfig,
      });
      return data;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to fetch product details")
      );
    }
  }
,
  { condition: withThrottle("fetchSingleProduct") }
);

export const updateProduct = createAsyncThunk(
  "admin/updateProduct",
  async ({ productId, updatedProduct }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(
        `/api/admin/products/${productId}`,
        updatedProduct,
        { ...authConfig }
      );
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to edit product"));
    }
  }
);

export const deleteProduct = createAsyncThunk(
  "admin/deleteProduct",
  async (productId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.delete(
        `/api/admin/products/${productId}`,
        { ...authConfig }
      );
      return { productId, message: data?.message || "Product deleted" };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to delete product"));
    }
  }
);

// ─────────────────────────────────────────────
// CATEGORIES
// ─────────────────────────────────────────────
export const fetchCategories = createAsyncThunk(
  "admin/fetchCategories",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/admin/categories", {
        ...authConfig,
      });
      return data;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to fetch categories")
      );
    }
  }
,
  { condition: withStaticCache("categories") }
);

export const createMainCategory = createAsyncThunk(
  "admin/createMainCategory",
  async (categoryData, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(
        "/api/admin/categories",
        categoryData,
        {
          headers: { "Content-Type": "application/json" },
          ...authConfig,
        }
      );
      return data.category;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to create category")
      );
    }
  }
);

export const updateMainCategory = createAsyncThunk(
  "admin/updateMainCategory",
  async ({ categoryId, categoryData }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(
        `/api/admin/categories/${categoryId}`,
        categoryData,
        {
          headers: { "Content-Type": "application/json" },
          ...authConfig,
        }
      );
      return data.category;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to update category")
      );
    }
  }
);

export const deleteMainCategory = createAsyncThunk(
  "admin/deleteMainCategory",
  async (categoryId, { rejectWithValue }) => {
    try {
      await axiosInstance.delete(`/api/admin/categories/${categoryId}`, {
        ...authConfig,
      });
      return categoryId;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to delete category")
      );
    }
  }
);

export const bulkCreateCategory = createAsyncThunk(
  "admin/bulkCreateCategory",
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(
        "/api/admin/categories/bulk",
        payload,
        { headers: { "Content-Type": "application/json" }, ...authConfig }
      );
      return data.category;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to bulk-create category tree")
      );
    }
  }
);

// ─────────────────────────────────────────────
// SUBCATEGORIES
// ─────────────────────────────────────────────
export const fetchSubcategories = createAsyncThunk(
  "admin/fetchSubcategories",
  async (mainCategoryId = null, { rejectWithValue }) => {
    try {
      let url = "/api/admin/subcategories";
      if (mainCategoryId) url += `?mainCategoryId=${mainCategoryId}`;

      const { data } = await axiosInstance.get(url, { ...authConfig });
      return data.subcategories || [];
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to fetch subcategories")
      );
    }
  }
,
  { condition: withStaticCache("subcategories") }
);

export const createSubcategory = createAsyncThunk(
  "admin/createSubcategory",
  async (formData, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(
        "/api/admin/subcategories",
        formData,
        {
          headers: { "Content-Type": "application/json" },
          ...authConfig,
        }
      );
      return data.subCategory;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to create subcategory")
      );
    }
  }
);

export const updateSubcategory = createAsyncThunk(
  "admin/updateSubcategory",
  async ({ subcategoryId, subcategoryData }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(
        `/api/admin/subcategories/${subcategoryId}`,
        subcategoryData,
        {
          headers: { "Content-Type": "application/json" },
          ...authConfig,
        }
      );
      return data.subCategory;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to update subcategory")
      );
    }
  }
);

export const deleteSubcategory = createAsyncThunk(
  "admin/deleteSubcategory",
  async (subcategoryId, { rejectWithValue }) => {
    try {
      await axiosInstance.delete(`/api/admin/subcategories/${subcategoryId}`, {
        ...authConfig,
      });
      return subcategoryId;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to delete subcategory")
      );
    }
  }
);

// ─────────────────────────────────────────────
// SUB-SUBCATEGORIES
// ─────────────────────────────────────────────
export const fetchSubSubcategories = createAsyncThunk(
  "admin/fetchSubSubcategories",
  async (subCategoryId, { rejectWithValue }) => {
    try {
      let url = "/api/admin/subsubcategories";
      if (subCategoryId) url += `?subCategoryId=${subCategoryId}`;

      const { data } = await axiosInstance.get(url, { ...authConfig });
      return data.subSubcategories || [];
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to fetch sub-subcategories")
      );
    }
  }
,
  { condition: withStaticCache("subSubcategories") }
);

export const createSubSubcategory = createAsyncThunk(
  "admin/createSubSubcategory",
  async (formData, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(
        "/api/admin/subsubcategories",
        formData,
        {
          headers: { "Content-Type": "application/json" },
          ...authConfig,
        }
      );
      return data.subSubCategory;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to create sub-subcategory")
      );
    }
  }
);

export const updateSubSubcategory = createAsyncThunk(
  "admin/updateSubSubcategory",
  async ({ id, formData }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(
        `/api/admin/subsubcategories/${id}`,
        formData,
        {
          headers: { "Content-Type": "application/json" },
          ...authConfig,
        }
      );
      return data.subSubCategory;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to update sub-subcategory")
      );
    }
  }
);

export const deleteSubSubcategory = createAsyncThunk(
  "admin/deleteSubSubcategory",
  async (id, { rejectWithValue }) => {
    try {
      await axiosInstance.delete(`/api/admin/subsubcategories/${id}`, {
        ...authConfig,
      });
      return id;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to delete sub-subcategory")
      );
    }
  }
);

// ─────────────────────────────────────────────
// COUPONS
// ─────────────────────────────────────────────
export const fetchAllCoupons = createAsyncThunk(
  "admin/fetchAllCoupons",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/admin/coupons", {
        ...authConfig,
      });
      return data.coupons || [];
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to fetch coupons"));
    }
  }
,
  { condition: withThrottle("fetchAllCoupons") }
);

export const createCoupon = createAsyncThunk(
  "admin/createCoupon",
  async (couponData, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(
        "/api/admin/coupons",
        couponData,
        { ...authConfig }
      );
      return data.coupon;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to create coupon"));
    }
  }
);

export const deleteCoupon = createAsyncThunk(
  "admin/deleteCoupon",
  async (couponId, { rejectWithValue }) => {
    try {
      await axiosInstance.delete(`/api/admin/coupons/${couponId}`, {
        ...authConfig,
      });
      return couponId;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to delete coupon"));
    }
  }
);

export const adminUpdateCoupon = createAsyncThunk(
  "admin/adminUpdateCoupon",
  async ({ couponId, couponData }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(
        `/api/admin/coupons/${couponId}`,
        couponData,
        { ...authConfig }
      );
      return { coupon: data.coupon, message: data.message };
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to update coupon")
      );
    }
  }
);

// ─────────────────────────────────────────────
// SALES
// ─────────────────────────────────────────────
export const fetchAllSales = createAsyncThunk(
  "sales/fetchAllSales",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/admin/sales", {
        ...authConfig,
      });
      return data.sales || [];
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to fetch sales"));
    }
  }
);

export const fetchSingleSale = createAsyncThunk(
  "sales/fetchSingleSale",
  async (saleId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(`/api/admin/sales/${saleId}`, {
        ...authConfig,
      });
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to fetch sale"));
    }
  }
);

export const createSale = createAsyncThunk(
  "sales/createSale",
  async (saleData, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post("/api/admin/sales", saleData, {
        headers: { "Content-Type": "multipart/form-data" },
        ...authConfig,
      });
      return data.sale;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to create sale"));
    }
  }
);

export const updateSale = createAsyncThunk(
  "sales/updateSale",
  async ({ saleId, saleData }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(
        `/api/admin/sales/${saleId}`,
        saleData,
        {
          headers: { "Content-Type": "application/json" },
          ...authConfig,
        }
      );
      return data.sale;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to update sale"));
    }
  }
);

export const deleteSale = createAsyncThunk(
  "sales/deleteSale",
  async (saleId, { rejectWithValue }) => {
    try {
      await axiosInstance.delete(`/api/admin/sales/${saleId}`, {
        ...authConfig,
      });
      return saleId;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to delete sale"));
    }
  }
);

// ─────────────────────────────────────────────
// ADMIN PROFILE / SECURITY / STATS
// ─────────────────────────────────────────────
export const fetchAdminProfile = createAsyncThunk(
  "admin/fetchAdminProfile",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/admin/profile", {
        ...authConfig,
      });
      return data.admin;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to fetch admin profile")
      );
    }
  }
,
  { condition: withThrottle("fetchAdminProfile") }
);

export const updateAdminProfile = createAsyncThunk(
  "admin/updateAdminProfile",
  async (profileData, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put("/api/admin/profile", profileData, {
        ...authConfig,
      });
      return data.admin;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to update admin profile")
      );
    }
  }
);

export const updateAdminSecurity = createAsyncThunk(
  "admin/updateAdminSecurity",
  async (securityData, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put("/api/admin/security", securityData, {
        headers: { "Content-Type": "application/json" },
        ...authConfig,
      });
      return data;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to update admin security")
      );
    }
  }
);

export const fetchAdminDashboardStats = createAsyncThunk(
  "admin/fetchAdminDashboardStats",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/admin/dashboard", {
        ...authConfig,
      });
      return data;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to fetch dashboard stats")
      );
    }
  }
,
  { condition: withThrottle("fetchAdminDashboardStats") }
);

export const fetchWeeklyTrends = createAsyncThunk(
  "admin/fetchWeeklyTrends",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(
        "/api/admin/analytics/weekly-trends",
        { ...authConfig }
      );
      return data.trends || [];
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to fetch weekly trends")
      );
    }
  }
,
  { condition: withThrottle("fetchWeeklyTrends") }
);

// ─────────────────────────────────────────────
// NOTIFICATIONS
// ─────────────────────────────────────────────
export const fetchAdminNotificationCount = createAsyncThunk(
  "admin/fetchAdminNotificationCount",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(
        "/api/admin/notifications/count",
        { ...authConfig }
      );
      return data.count || 0;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to fetch notification count")
      );
    }
  }
,
  { condition: withThrottle("fetchAdminNotificationCount") }
);

export const fetchAdminNotifications = createAsyncThunk(
  "admin/fetchAdminNotifications",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/admin/notifications", {
        ...authConfig,
      });
      return data.notifications || data || [];
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to fetch notifications")
      );
    }
  }
,
  { condition: withThrottle("fetchAdminNotifications") }
);

export const markNotificationAsRead = createAsyncThunk(
  "admin/markNotificationAsRead",
  async (notificationId, { rejectWithValue }) => {
    try {
      await axiosInstance.put(
        `/api/admin/notifications/${notificationId}/read`,
        {},
        { ...authConfig }
      );
      return notificationId;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to mark notification as read")
      );
    }
  }
);

export const deleteAdminNotification = createAsyncThunk(
  "admin/deleteAdminNotification",
  async (id, { rejectWithValue }) => {
    try {
      await axiosInstance.delete(`/api/admin/notifications/${id}`, {
        ...authConfig,
      });
      return id;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to delete notification")
      );
    }
  }
);

// ─────────────────────────────────────────────
// STATE
// ─────────────────────────────────────────────
const initialState = {
  adminInfo: getAdminInfoFromStorage(),
  users: [],
  vendors: [],
  vendorApplications: [],
  userOrders: [],
  orders: [],
  singleOrder: null,
  singleVendor: null,
  products: [],
  singleProduct: null,
  categories: [],
  subcategories: [],
  subSubcategories: [],
  coupons: [],
  sales: [],
  singleSale: null,
  dashboardStats: null,
  bestSellers: [],
  recentOrders: [],
  weeklyTrends: [],
  notificationCount: 0,
  notifications: [],
  isLoading: false,
  isProfileLoaded: false,
  error: null,
  message: null,
};

// ─────────────────────────────────────────────
// SLICE
// ─────────────────────────────────────────────
const adminSlice = createSlice({
  name: "admin",
  initialState,
  reducers: {
    clearAdminMessage(state) {
      state.message = null;
    },
    clearAdminError(state) {
      state.error = null;
    },
    setSingleVendor(state, action) {
      state.singleVendor = action.payload;
    },
    clearAdminUser(state) {
      state.adminInfo = null;
      state.error = null;
      state.message = null;
      state.isProfileLoaded = false;
    },
    setAdminLoading(state, action) {
      state.isLoading = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Current Admin (Clerk-synced)
      .addCase(fetchCurrentAdmin.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchCurrentAdmin.fulfilled, (state, action) => {
        state.isLoading = false;
        state.adminInfo = action.payload;
        state.isProfileLoaded = true;
      })
      .addCase(fetchCurrentAdmin.rejected, (state, action) => {
        state.isLoading = false;
        state.isProfileLoaded = true;
        state.adminInfo = null;
        clearAdminInfoFromStorage();
        // Don't set error here — user might just not be an admin
        // The AdminAuthSync component handles the redirect
      })
      // auth
      .addCase(registerAdmin.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(registerAdmin.fulfilled, (state, action) => {
        state.isLoading = false;
        state.adminInfo = action.payload.admin || action.payload;
        state.message = action.payload.message || "Admin registered successfully";
      })
      .addCase(registerAdmin.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(loginAdmin.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginAdmin.fulfilled, (state, action) => {
        state.isLoading = false;
        state.adminInfo = action.payload.admin || action.payload;
        state.message = action.payload.message || "Login successful";
      })
      .addCase(loginAdmin.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(forgotAdminPassword.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(forgotAdminPassword.fulfilled, (state, action) => {
        state.isLoading = false;
        state.message = action.payload;
      })
      .addCase(forgotAdminPassword.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(resetAdminPassword.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(resetAdminPassword.fulfilled, (state, action) => {
        state.isLoading = false;
        state.message = action.payload;
      })
      .addCase(resetAdminPassword.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(logoutAdmin.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(logoutAdmin.fulfilled, (state, action) => {
        state.isLoading = false;
        state.adminInfo = null;
        state.message = action.payload;
      })
      .addCase(logoutAdmin.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // users
      .addCase(fetchAllUsers.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchAllUsers.fulfilled, (state, action) => {
        state.isLoading = false;
        state.users = action.payload.users || [];
        state.message = action.payload.message || null;
      })
      .addCase(fetchAllUsers.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(updateUser.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(updateUser.fulfilled, (state, action) => {
        state.isLoading = false;
        const updatedUser = action.payload.user;
        state.message = action.payload.message || "User updated successfully";
        if (updatedUser?._id) {
          state.users = state.users.map((user) =>
            user._id === updatedUser._id ? updatedUser : user
          );
        }
      })
      .addCase(updateUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(deleteUser.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(deleteUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.users = state.users.filter((user) => user._id !== action.payload.userId);
        state.message = action.payload.message;
      })
      .addCase(deleteUser.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(fetchUserOrders.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchUserOrders.fulfilled, (state, action) => {
        state.isLoading = false;
        state.userOrders = action.payload.orders || [];
        state.message = action.payload.message || null;
      })
      .addCase(fetchUserOrders.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // vendors
      
      // Vendor Applications
      
      .addCase(fetchVendorApplicationById.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchVendorApplicationById.fulfilled, (state, action) => {
        state.isLoading = false;
        // Optionally update the vendorApplications array if it's there
        const index = state.vendorApplications.findIndex(a => a._id === action.payload._id);
        if (index !== -1) {
          state.vendorApplications[index] = action.payload;
        } else {
          state.vendorApplications.push(action.payload);
        }
      })
      .addCase(fetchVendorApplicationById.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

.addCase(fetchVendorApplications.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchVendorApplications.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendorApplications = action.payload;
        state.error = null;
      })
      .addCase(fetchVendorApplications.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(fetchAllVendors.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchAllVendors.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendors = action.payload;
      })
      .addCase(fetchAllVendors.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(fetchVendorById.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchVendorById.fulfilled, (state, action) => {
        state.isLoading = false;
        state.singleVendor = action.payload;
      })
      .addCase(fetchVendorById.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(updateVendor.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(updateVendor.fulfilled, (state, action) => {
        state.isLoading = false;
        const updatedVendor = action.payload.vendor;
        state.message = action.payload.message || "Vendor updated successfully";
        if (updatedVendor?._id) {
          state.vendors = state.vendors.map((vendor) =>
            vendor._id === updatedVendor._id ? updatedVendor : vendor
          );
        }
      })
      .addCase(updateVendor.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(deleteVendor.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(deleteVendor.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendors = state.vendors.filter((v) => v._id !== action.payload.vendorId);
        state.message = action.payload.message;
      })
      .addCase(deleteVendor.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(blockVendor.fulfilled, (state, action) => {
        state.isLoading = false;
        const updatedVendor = action.payload.vendor;
        if (updatedVendor?._id) {
          state.vendors = state.vendors.map((vendor) =>
            vendor._id === updatedVendor._id ? updatedVendor : vendor
          );
        }
        state.message = action.payload.message || "Vendor blocked successfully";
      })
      .addCase(blockVendor.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(unblockVendor.fulfilled, (state, action) => {
        state.isLoading = false;
        const updatedVendor = action.payload.vendor;
        if (updatedVendor?._id) {
          state.vendors = state.vendors.map((vendor) =>
            vendor._id === updatedVendor._id ? updatedVendor : vendor
          );
        }
        state.message = action.payload.message || "Vendor unblocked successfully";
      })
      .addCase(unblockVendor.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(approveVendor.fulfilled, (state, action) => {
        state.isLoading = false;
        const updatedApp = action.payload.application;
        if (updatedApp?._id) {
          state.vendorApplications = state.vendorApplications.map((app) =>
            app._id === updatedApp._id ? updatedApp : app
          );
        }
      })
      .addCase(approveVendor.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(rejectVendor.fulfilled, (state, action) => {
        state.isLoading = false;
        const updatedApp = action.payload.application;
        if (updatedApp?._id) {
          state.vendorApplications = state.vendorApplications.map((app) =>
            app._id === updatedApp._id ? updatedApp : app
          );
        }
      })
      .addCase(rejectVendor.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      .addCase(deleteVendorApplication.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendorApplications = state.vendorApplications.filter(
          (app) => app._id !== action.payload.applicationId
        );
      })
      .addCase(deleteVendorApplication.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      .addCase(requestVendorMoreInfo.fulfilled, (state, action) => {
        state.isLoading = false;
        const updatedApp = action.payload.application;
        if (updatedApp?._id) {
          state.vendorApplications = state.vendorApplications.map((app) =>
            app._id === updatedApp._id ? updatedApp : app
          );
        }
      })
      .addCase(requestVendorMoreInfo.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // orders
      .addCase(fetchOrders.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.isLoading = false;
        state.orders = action.payload;
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(fetchSingleOrder.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchSingleOrder.fulfilled, (state, action) => {
        state.isLoading = false;
        state.singleOrder = action.payload.order || action.payload;
      })
      .addCase(fetchSingleOrder.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(updateOrderStatus.fulfilled, (state, action) => {
        const updatedOrder = action.payload.order;
        if (updatedOrder?._id) {
          state.orders = state.orders.map((order) =>
            order._id === updatedOrder._id ? updatedOrder : order
          );
          if (state.singleOrder?._id === updatedOrder._id) {
            state.singleOrder = updatedOrder;
          }
        }
      })
      .addCase(assignOrderDeliveryPerson.fulfilled, (state, action) => {
        const updatedOrder = action.payload.order;
        if (updatedOrder?._id) {
          state.orders = state.orders.map((order) =>
            order._id === updatedOrder._id ? updatedOrder : order
          );
          if (state.singleOrder?._id === updatedOrder._id) {
            state.singleOrder = {
              ...updatedOrder,
              deliveryPerson: action.payload.deliveryPerson || updatedOrder.deliveryPerson,
            };
          }
        }
      })
      .addCase(updateOrderStatus.rejected, (state, action) => {
        state.error = action.payload;
      })

      .addCase(updateOrder.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(updateOrder.fulfilled, (state, action) => {
        state.isLoading = false;
        const updatedOrder = action.payload.order || action.payload;
        if (updatedOrder?._id) {
          state.orders = state.orders.map((order) =>
            order._id === updatedOrder._id ? updatedOrder : order
          );
          if (state.singleOrder?._id === updatedOrder._id) {
            state.singleOrder = updatedOrder;
          }
        }
        state.message = action.payload?.message || "Order updated successfully";
      })
      .addCase(updateOrder.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(deleteOrder.fulfilled, (state, action) => {
        state.orders = state.orders.filter((order) => order._id !== action.payload.id);
        if (state.singleOrder?._id === action.payload.id) {
          state.singleOrder = null;
        }
        state.message = action.payload.message;
      })
      .addCase(deleteOrder.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })



      // products
      .addCase(createProduct.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createProduct.fulfilled, (state, action) => {
        state.isLoading = false;
        state.products.push(action.payload);
      })
      .addCase(createProduct.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(fetchAllProducts.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchAllProducts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.products = action.payload.products || action.payload || [];
      })
      .addCase(fetchAllProducts.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(fetchSingleProduct.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchSingleProduct.fulfilled, (state, action) => {
        state.isLoading = false;
        state.singleProduct = action.payload.product || action.payload;
      })
      .addCase(fetchSingleProduct.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(updateProduct.fulfilled, (state, action) => {
        const updatedProduct = action.payload.product || action.payload;
        if (updatedProduct?._id) {
          state.products = state.products.map((product) =>
            product._id === updatedProduct._id ? updatedProduct : product
          );
          if (state.singleProduct?._id === updatedProduct._id) {
            state.singleProduct = updatedProduct;
          }
        }
      })
      .addCase(updateProduct.rejected, (state, action) => {
        state.error = action.payload;
      })

      .addCase(deleteProduct.fulfilled, (state, action) => {
        state.products = state.products.filter(
          (product) => product._id !== action.payload.productId
        );
        if (state.singleProduct?._id === action.payload.productId) {
          state.singleProduct = null;
        }
        state.message = action.payload.message;
      })
      .addCase(deleteProduct.rejected, (state, action) => {
        state.error = action.payload;
      })

      // categories
      .addCase(fetchCategories.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.isLoading = false;
        state.categories = action.payload.categories || action.payload || [];
      })
      .addCase(fetchCategories.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(createMainCategory.fulfilled, (state, action) => {
        state.categories.push(action.payload);
      })
      .addCase(updateMainCategory.fulfilled, (state, action) => {
        const index = state.categories.findIndex(
          (category) => category._id === action.payload._id
        );
        if (index !== -1) state.categories[index] = action.payload;
      })
      .addCase(deleteMainCategory.fulfilled, (state, action) => {
        state.categories = state.categories.filter(
          (category) => category._id !== action.payload
        );
      })
      // bulkCreateCategory — push the new main category and all its nested children
      .addCase(bulkCreateCategory.fulfilled, (state, action) => {
        const newCategory = action.payload;
        if (!newCategory) return;
        // Add the main category
        state.categories.push(newCategory);
        // Add each subcategory to the subcategories list
        if (Array.isArray(newCategory.subcategories)) {
          newCategory.subcategories.forEach((sub) => {
            if (!state.subcategories.find((s) => s._id === sub._id)) {
              state.subcategories.push(sub);
            }
            // Add each sub-subcategory
            if (Array.isArray(sub.subsubcategories)) {
              sub.subsubcategories.forEach((ss) => {
                if (!state.subSubcategories.find((s) => s._id === ss._id)) {
                  state.subSubcategories.push(ss);
                }
              });
            }
          });
        }
      })

      // subcategories
      .addCase(fetchSubcategories.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchSubcategories.fulfilled, (state, action) => {
        state.isLoading = false;
        state.subcategories = action.payload;
      })
      .addCase(fetchSubcategories.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(createSubcategory.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(createSubcategory.fulfilled, (state, action) => {
        state.isLoading = false;
        state.subcategories.push(action.payload);
      })
      .addCase(createSubcategory.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(updateSubcategory.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(updateSubcategory.fulfilled, (state, action) => {
        state.isLoading = false;
        const index = state.subcategories.findIndex(
          (subcat) => subcat._id === action.payload._id
        );
        if (index !== -1) state.subcategories[index] = action.payload;
      })
      .addCase(updateSubcategory.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(deleteSubcategory.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(deleteSubcategory.fulfilled, (state, action) => {
        state.isLoading = false;
        state.subcategories = state.subcategories.filter(
          (subcat) => subcat._id !== action.payload
        );
      })
      .addCase(deleteSubcategory.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // sub-subcategories
      .addCase(fetchSubSubcategories.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchSubSubcategories.fulfilled, (state, action) => {
        state.isLoading = false;
        state.subSubcategories = action.payload;
      })
      .addCase(fetchSubSubcategories.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(createSubSubcategory.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(createSubSubcategory.fulfilled, (state, action) => {
        state.isLoading = false;
        state.subSubcategories.push(action.payload);
      })
      .addCase(createSubSubcategory.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(updateSubSubcategory.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(updateSubSubcategory.fulfilled, (state, action) => {
        state.isLoading = false;
        const index = state.subSubcategories.findIndex(
          (item) => item._id === action.payload._id
        );
        if (index !== -1) state.subSubcategories[index] = action.payload;
      })
      .addCase(updateSubSubcategory.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(deleteSubSubcategory.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(deleteSubSubcategory.fulfilled, (state, action) => {
        state.isLoading = false;
        state.subSubcategories = state.subSubcategories.filter(
          (item) => item._id !== action.payload
        );
      })
      .addCase(deleteSubSubcategory.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // coupons
      .addCase(fetchAllCoupons.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAllCoupons.fulfilled, (state, action) => {
        state.isLoading = false;
        state.coupons = action.payload;
      })
      .addCase(fetchAllCoupons.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(createCoupon.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createCoupon.fulfilled, (state, action) => {
        state.isLoading = false;
        state.coupons.push(action.payload);
      })
      .addCase(createCoupon.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(deleteCoupon.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(deleteCoupon.fulfilled, (state, action) => {
        state.isLoading = false;
        state.coupons = state.coupons.filter(
          (coupon) => coupon._id !== action.payload
        );
      })
      .addCase(deleteCoupon.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(adminUpdateCoupon.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(adminUpdateCoupon.fulfilled, (state, action) => {
        state.isLoading = false;
        state.coupons = state.coupons.map((coupon) =>
          coupon._id === action.payload.coupon._id
            ? action.payload.coupon
            : coupon
        );
        state.message = action.payload.message || "Coupon updated successfully";
      })
      .addCase(adminUpdateCoupon.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // sales
      .addCase(fetchAllSales.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAllSales.fulfilled, (state, action) => {
        state.isLoading = false;
        state.sales = action.payload;
      })
      .addCase(fetchAllSales.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(fetchSingleSale.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchSingleSale.fulfilled, (state, action) => {
        state.isLoading = false;
        state.singleSale = action.payload.sale || action.payload;
      })
      .addCase(fetchSingleSale.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(createSale.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(createSale.fulfilled, (state, action) => {
        state.isLoading = false;
        state.sales.push(action.payload);
      })
      .addCase(createSale.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(updateSale.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(updateSale.fulfilled, (state, action) => {
        state.isLoading = false;
        const updated = action.payload.sale || action.payload;
        const idx = state.sales.findIndex((s) => s._id === updated._id);
        if (idx !== -1) state.sales[idx] = updated;
      })
      .addCase(updateSale.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(deleteSale.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(deleteSale.fulfilled, (state, action) => {
        state.isLoading = false;
        state.sales = state.sales.filter((s) => s._id !== action.payload);
      })
      .addCase(deleteSale.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // profile/security/stats
      .addCase(fetchAdminProfile.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchAdminProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.adminInfo = action.payload;
      })
      .addCase(fetchAdminProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(updateAdminProfile.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(updateAdminProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.adminInfo = action.payload;
        state.message = "Profile updated successfully!";
      })
      .addCase(updateAdminProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(updateAdminSecurity.pending, (state) => {
        state.isLoading = true;
        state.error = null;
        state.message = null;
      })
      .addCase(updateAdminSecurity.fulfilled, (state, action) => {
        state.isLoading = false;
        state.adminInfo = action.payload.admin || state.adminInfo;
        state.message = action.payload.message || "Security updated successfully!";
      })
      .addCase(updateAdminSecurity.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(fetchAdminDashboardStats.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchAdminDashboardStats.fulfilled, (state, action) => {
        state.isLoading = false;
        state.dashboardStats = action.payload;
      })
      .addCase(fetchAdminDashboardStats.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      .addCase(fetchWeeklyTrends.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchWeeklyTrends.fulfilled, (state, action) => {
        state.isLoading = false;
        state.weeklyTrends = action.payload;
      })
      .addCase(fetchWeeklyTrends.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // notifications
      .addCase(fetchAdminNotifications.fulfilled, (state, action) => {
        state.notifications = action.payload;
        state.notificationCount = action.payload.filter((n) => !n.isRead).length;
      })
      .addCase(fetchAdminNotificationCount.fulfilled, (state, action) => {
        state.notificationCount = action.payload;
      })
      .addCase(markNotificationAsRead.fulfilled, (state, action) => {
        const id = action.payload;
        const notification = state.notifications.find((n) => n._id === id);
        if (notification) notification.isRead = true;
        state.notificationCount = state.notifications.filter((n) => !n.isRead).length;
      })
      .addCase(deleteAdminNotification.fulfilled, (state, action) => {
        state.notifications = state.notifications.filter((n) => n._id !== action.payload);
        state.notificationCount = state.notifications.filter((n) => !n.isRead).length;
      })

      // generic loading resets on failed fetches not already handled
      .addMatcher(
        (action) => action.type.startsWith("admin/") && action.type.endsWith("/rejected"),
        (state, action) => {
          state.isLoading = false;
          if (!state.error) state.error = action.payload || "Something went wrong";
        }
      );
  },
});

export const { clearAdminMessage, clearAdminError, setSingleVendor, clearAdminUser, setAdminLoading } = adminSlice.actions;
export default adminSlice.reducer;
export const deleteVendorApplication = createAsyncThunk(
  "admin/deleteVendorApplication",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.delete(`/api/vendors/admin/applications/${id}`);
      return data;
    } catch (error) {
      return rejectWithValue(
        error.response && error.response.data.error
          ? error.response.data.error
          : error.message
      );
    }
  }
);

;