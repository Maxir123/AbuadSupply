import axiosInstance from "@/utils/axiosInstance";
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

// ================= Helper: clean localStorage =================
const isBrowser = () => typeof window !== "undefined";

const clearVendorStorage = () => {
  if (!isBrowser()) return;
  localStorage.removeItem("vendorInfo");
  // also clear any other vendor-related persisted keys
  localStorage.removeItem("vendorToken"); // if any
};

// ================= Thunks =================

// 🟢 Fetch profile – ALWAYS fresh from backend
export const fetchVendorProfile = createAsyncThunk(
  "vendor/fetchVendorProfile",
  async (clerkToken, { rejectWithValue }) => {
    try {
      const headers = clerkToken ? { Authorization: `Bearer ${clerkToken}` } : {};
      const { data } = await axiosInstance.get("/api/vendors/profile", {
        withCredentials: true,
        headers,
      });
      if (data.success && data.vendor) {
        return data.vendor;
      }
      throw new Error("Invalid profile response");
    } catch (error) {
      return rejectWithValue(
        error?.response?.data?.message || error?.response?.data?.error || error.message || "Failed to fetch profile"
      );
    }
  }
);

// Register
export const registerVendor = createAsyncThunk(
  "vendor/registerVendor",
  async (formData, { rejectWithValue, dispatch }) => {
    try {
      const { data } = await axiosInstance.post("/api/vendors/register", formData);
      if (data?.vendor) {
        // after register, fetch fresh profile
        await dispatch(fetchVendorProfile()).unwrap();
      }
      return data;
    } catch (error) {
      return rejectWithValue(
        error?.response?.data?.error || error.message || "Registration failed"
      );
    }
  }
);

// Login
export const loginVendor = createAsyncThunk(
  "vendor/loginVendor",
  async (vendorData, { rejectWithValue, dispatch }) => {
    try {
      const { data } = await axiosInstance.post("/api/vendors/login", vendorData, {
        withCredentials: true,
        headers: { "Content-Type": "application/json" },
      });
      if (data?.vendor) {
        // fetch fresh profile after login
        await dispatch(fetchVendorProfile()).unwrap();
      }
      return data;
    } catch (error) {
      return rejectWithValue(
        error?.response?.data?.error || error.message || "Login failed"
      );
    }
  }
);

// Forgot password
export const forgotVendorPassword = createAsyncThunk(
  "vendor/forgotVendorPassword",
  async (email, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post("/api/vendors/forgot-password", { email });
      return data.message;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.error || "Failed to send reset email");
    }
  }
);

// Reset password
export const resetVendorPassword = createAsyncThunk(
  "vendor/resetVendorPassword",
  async ({ token, newPassword, confirmPassword }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post("/api/vendors/reset-password", {
        token,
        newPassword,
        confirmPassword,
      });
      return data.message;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.error || "Failed to reset password");
    }
  }
);

// Logout
export const logoutVendor = createAsyncThunk(
  "vendor/logoutVendor",
  async (_, { rejectWithValue }) => {
    try {
      await axiosInstance.get("/api/vendors/logout", { withCredentials: true });
      clearVendorStorage();
      if (isBrowser()) {
        localStorage.removeItem("cartItems");
        localStorage.removeItem("wishListItems");
      }
      return "Logged out";
    } catch (error) {
      return rejectWithValue(error?.response?.data?.error || "Logout failed");
    }
  }
);

// Get all vendors (public)
export const getAllVendors = createAsyncThunk(
  "vendor/getAllVendors",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/vendors");
      return data.vendors;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.error || "Failed to fetch vendors");
    }
  }
);

// Get vendor info by ID (public)
export const getVendorInfo = createAsyncThunk(
  "vendor/getVendorInfo",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(`/api/vendors/${id}`);
      return data.vendor;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.error || "Failed to fetch vendor info");
    }
  }
);

// Update vendor profile
export const updateVendorInformation = createAsyncThunk(
  "vendor/updateVendorInformation",
  async ({ name, description, address, phoneNumber, zipCode, email, storeNameColor, id }, { rejectWithValue, dispatch }) => {
    try {
      const { data } = await axiosInstance.put(
        "/api/vendors/update-vendor-info",
        { name, description, address, phoneNumber, zipCode, email, storeNameColor, id },
        { withCredentials: true }
      );
      // after update, refresh profile
      await dispatch(fetchVendorProfile()).unwrap();
      return data.vendor;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.error || "Failed to update vendor information");
    }
  }
);

// Update avatar
export const updateVendorAvatar = createAsyncThunk(
  "vendor/updateVendorAvatar",
  async ({ id, avatar }, { rejectWithValue, dispatch }) => {
    try {
      const formData = new FormData();
      formData.append("avatar", avatar);
      const response = await axiosInstance.put(`/api/vendors/update-avatar/${id}`, formData, {
        withCredentials: true,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      await dispatch(fetchVendorProfile()).unwrap();
      return response.data.vendor;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.error || "Error updating avatar");
    }
  }
);

// Update banner
export const updateVendorBanner = createAsyncThunk(
  "vendor/updateVendorBanner",
  async ({ id, banner }, { rejectWithValue, dispatch }) => {
    try {
      const formData = new FormData();
      formData.append("banner", banner);
      const response = await axiosInstance.put(`/api/vendors/update-banner/${id}`, formData, {
        withCredentials: true,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      await dispatch(fetchVendorProfile()).unwrap();
      return response.data.vendor;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.error || "Error updating banner");
    }
  }
);

// Fetch vendor by ID (admin or public)
export const fetchVendorById = createAsyncThunk(
  "vendor/fetchVendorById",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(`/api/vendors/${id}`);
      return data.vendor;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.error || "Failed to fetch vendor");
    }
  }
);

// Statistics
export const getVendorStatistics = createAsyncThunk(
  "vendor/getVendorStatistics",
  async (vendorId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(`/api/vendors/${vendorId}/statistics`);
      return { vendorId, ...data };
    } catch (error) {
      return rejectWithValue(error?.response?.data?.error || "Failed to fetch statistics");
    }
  }
);

// Bank info
export const createVendorBankInfo = createAsyncThunk(
  "vendor/createVendorBankInfo",
  async ({ bankDetails, vendorId }, { rejectWithValue, dispatch }) => {
    try {
      const { data } = await axiosInstance.post(`/api/vendors/${vendorId}/bank-info`, bankDetails);
      await dispatch(fetchVendorProfile()).unwrap();
      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.error || "Failed to create bank info");
    }
  }
);

export const updateVendorBankInfo = createAsyncThunk(
  "vendor/updateVendorBankInfo",
  async ({ bankDetails, vendorId }, { rejectWithValue, dispatch }) => {
    try {
      const { data } = await axiosInstance.put(`/api/vendors/${vendorId}/bank-info`, bankDetails);
      await dispatch(fetchVendorProfile()).unwrap();
      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.error || "Failed to update bank info");
    }
  }
);

// Notifications
export const fetchVendorNotificationCount = createAsyncThunk(
  "vendor/fetchVendorNotificationCount",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/vendors/notifications/count", {
        withCredentials: true,
      });
      return data.count;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.error || "Failed to fetch notification count");
    }
  }
);

export const fetchVendorNotifications = createAsyncThunk(
  "vendor/fetchVendorNotifications",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/vendors/notifications", {
        withCredentials: true,
      });
      return data.notifications;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.error || "Failed to fetch notifications");
    }
  }
);

export const markVendorNotificationAsRead = createAsyncThunk(
  "vendor/markVendorNotificationAsRead",
  async (id, { rejectWithValue }) => {
    try {
      await axiosInstance.put(`/api/vendors/notifications/${id}/read`, {}, { withCredentials: true });
      return id;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.error || "Failed to mark as read");
    }
  }
);

export const deleteVendorNotification = createAsyncThunk(
  "vendor/deleteVendorNotification",
  async (id, { rejectWithValue }) => {
    try {
      await axiosInstance.delete(`/api/vendors/notifications/${id}`, { withCredentials: true });
      return id;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.error || "Failed to delete notification");
    }
  }
);

// Wallet Withdrawals
export const requestWithdrawal = createAsyncThunk(
  "vendor/requestWithdrawal",
  async (amount, { rejectWithValue, dispatch }) => {
    try {
      const { data } = await axiosInstance.post("/api/wallet/withdraw", { amount }, { withCredentials: true });
      await dispatch(getWithdrawals()).unwrap();
      await dispatch(fetchVendorProfile()).unwrap(); // refresh balance
      return data;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.message || error?.response?.data?.error || "Failed to request withdrawal");
    }
  }
);

export const getWithdrawals = createAsyncThunk(
  "vendor/getWithdrawals",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/wallet/withdrawals", { withCredentials: true });
      return data.data; // data.data contains the list based on standard response formatting
    } catch (error) {
      return rejectWithValue(error?.response?.data?.message || error?.response?.data?.error || "Failed to fetch withdrawals");
    }
  }
);

// ================= Initial State =================
// ❌ No more reading from localStorage – we start empty and rely on API calls.
const initialState = {
  isLoading: false,
  vendorInfo: null,          // will be set after fetchVendorProfile
  vendors: [],
  vendorStatistics: {},
  notificationCount: 0,
  notifications: [],
  withdrawals: [],
  error: null,
  success: false,
  status: "idle",
};

// ================= Slice =================
const vendorSlice = createSlice({
  name: "vendor",
  initialState,
  reducers: {
    clearVendorError: (state) => {
      state.error = null;
    },
    clearVendorSuccess: (state) => {
      state.success = false;
    },
    clearVendorState: (state) => {
      state.error = null;
      state.success = false;
      state.status = "idle";
    },
    resetVendor: (state) => {
      state.vendorInfo = null;
      state.error = null;
      state.success = false;
      state.status = "idle";
    },
    // Manual refresh action (can be dispatched from components)
    refreshVendorProfile: (state) => {
      // just a marker, the actual fetch is done via thunk
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchVendorProfile
      .addCase(fetchVendorProfile.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchVendorProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendorInfo = action.payload;
        state.status = "succeeded";
      })
      .addCase(fetchVendorProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
        state.status = "failed";
        // If fetch fails (e.g., not logged in), keep vendorInfo null
      })

      // Register
      .addCase(registerVendor.pending, (state) => {
        state.isLoading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(registerVendor.fulfilled, (state) => {
        state.isLoading = false;
        state.success = true;
        // vendorInfo already updated by fetchVendorProfile inside thunk
      })
      .addCase(registerVendor.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
        state.success = false;
      })

      // Login
      .addCase(loginVendor.pending, (state) => {
        state.isLoading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(loginVendor.fulfilled, (state) => {
        state.isLoading = false;
        state.success = true;
        // vendorInfo updated by fetchVendorProfile inside thunk
      })
      .addCase(loginVendor.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
        state.success = false;
      })

      // Forgot/Reset password
      .addCase(forgotVendorPassword.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(forgotVendorPassword.fulfilled, (state) => {
        state.isLoading = false;
        state.success = true;
      })
      .addCase(forgotVendorPassword.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      .addCase(resetVendorPassword.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(resetVendorPassword.fulfilled, (state) => {
        state.isLoading = false;
        state.success = true;
      })
      .addCase(resetVendorPassword.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Logout
      .addCase(logoutVendor.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(logoutVendor.fulfilled, (state) => {
        state.isLoading = false;
        state.vendorInfo = null;
        state.success = true;
        state.notifications = [];
        state.notificationCount = 0;
      })
      .addCase(logoutVendor.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Get all vendors
      .addCase(getAllVendors.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getAllVendors.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendors = action.payload || [];
      })
      .addCase(getAllVendors.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Get vendor info by ID (public)
      .addCase(getVendorInfo.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getVendorInfo.fulfilled, (state, action) => {
        state.isLoading = false;
        // Don't overwrite the logged-in vendor's info unless it's the same ID
        if (state.vendorInfo?._id !== action.payload?._id) {
          // store in a separate field if needed, but for now just ignore
        }
      })
      .addCase(getVendorInfo.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Update vendor info
      .addCase(updateVendorInformation.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(updateVendorInformation.fulfilled, (state, action) => {
        state.isLoading = false;
        state.success = true;
        state.vendorInfo = action.payload; // Update immediately with returned data
      })
      .addCase(updateVendorInformation.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Avatar
      .addCase(updateVendorAvatar.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(updateVendorAvatar.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendorInfo = action.payload; // Update immediately with returned data
      })
      .addCase(updateVendorAvatar.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Banner
      .addCase(updateVendorBanner.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(updateVendorBanner.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendorInfo = action.payload; // Update immediately with returned data
      })
      .addCase(updateVendorBanner.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Fetch by ID
      .addCase(fetchVendorById.pending, (state) => {
        state.status = "loading";
      })
      .addCase(fetchVendorById.fulfilled, (state, action) => {
        state.status = "succeeded";
        // optionally store in a separate map
      })
      .addCase(fetchVendorById.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })

      // Statistics
      .addCase(getVendorStatistics.fulfilled, (state, action) => {
        const { vendorId, productCount, averageRating, reviewCount } = action.payload;
        state.vendorStatistics[vendorId] = { productCount, averageRating, reviewCount };
      })

      // Bank info
      .addCase(createVendorBankInfo.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendorInfo = action.payload; // Update immediately with returned data
      })
      .addCase(updateVendorBankInfo.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendorInfo = action.payload; // Update immediately with returned data
      })

      // Notifications
      .addCase(fetchVendorNotificationCount.fulfilled, (state, action) => {
        state.notificationCount = action.payload || 0;
      })
      .addCase(fetchVendorNotifications.fulfilled, (state, action) => {
        state.notifications = action.payload || [];
        state.notificationCount = state.notifications.filter((n) => !n.isRead).length;
      })
      .addCase(markVendorNotificationAsRead.fulfilled, (state, action) => {
        const id = action.payload;
        const idx = state.notifications.findIndex((n) => n._id === id);
        if (idx !== -1) state.notifications[idx].isRead = true;
        state.notificationCount = state.notifications.filter((n) => !n.isRead).length;
      })
      .addCase(deleteVendorNotification.fulfilled, (state, action) => {
        state.notifications = state.notifications.filter((n) => n._id !== action.payload);
        state.notificationCount = state.notifications.filter((n) => !n.isRead).length;
      })
      
      // Withdrawals
      .addCase(getWithdrawals.fulfilled, (state, action) => {
        state.withdrawals = action.payload || [];
      });
  },
});

export const {
  clearVendorError,
  clearVendorSuccess,
  clearVendorState,
  resetVendor,
  refreshVendorProfile,
} = vendorSlice.actions;

export default vendorSlice.reducer;