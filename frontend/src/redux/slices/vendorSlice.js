import axiosInstance from "@/utils/axiosInstance";
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────
const isBrowser = () => typeof window !== "undefined";

const getVendorInfoFromLocalStorage = () => {
  if (!isBrowser()) return null;

  try {
    const vendorInfo = localStorage.getItem("vendorInfo");
    return vendorInfo ? JSON.parse(vendorInfo) : null;
  } catch (error) {
    console.error("Failed to parse vendorInfo from localStorage:", error);
    return null;
  }
};

const setVendorInfoToLocalStorage = (vendorInfo) => {
  if (!isBrowser()) return;
  try {
    localStorage.setItem("vendorInfo", JSON.stringify(vendorInfo));
  } catch (error) {
    console.error("Failed to save vendorInfo to localStorage:", error);
  }
};

const removeVendorInfoFromLocalStorage = () => {
  if (!isBrowser()) return;
  try {
    localStorage.removeItem("vendorInfo");
  } catch (error) {
    console.error("Failed to remove vendorInfo from localStorage:", error);
  }
};

const getErrorMessage = (error, fallback = "Something went wrong") => {
  return (
    error?.response?.data?.error ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
};

// ─────────────────────────────────────────────
// Thunks
// ─────────────────────────────────────────────

// Vendor register
export const registerVendor = createAsyncThunk(
  "vendor/registerVendor",
  async (formData, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(
        "/api/vendors/register",
        formData
        // Do NOT set Content-Type manually for FormData in browser
      );

      if (data?.vendor) {
        setVendorInfoToLocalStorage(data.vendor);
      }

      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Vendor registration failed"));
    }
  }
);

// Vendor login
export const loginVendor = createAsyncThunk(
  "vendor/loginVendor",
  async (vendorData, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post("/api/vendors/login", vendorData, {
        withCredentials: true,
        headers: { "Content-Type": "application/json" },
      });

      if (data?.vendor) {
        setVendorInfoToLocalStorage(data.vendor);
      }

      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Login failed"));
    }
  }
);

// Forgot Vendor Password
export const forgotVendorPassword = createAsyncThunk(
  "vendor/forgotVendorPassword",
  async (email, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post("/api/vendors/forgot-password", { email });
      return data.message;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to send reset email"));
    }
  }
);

// Reset Vendor Password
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
      return rejectWithValue(getErrorMessage(error, "Failed to reset password"));
    }
  }
);

// Vendor logout
export const logoutVendor = createAsyncThunk(
  "vendor/logoutVendor",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/vendors/logout", {
        withCredentials: true,
      });

      removeVendorInfoFromLocalStorage();
      if (isBrowser()) {
        localStorage.removeItem("cartItems");
        localStorage.removeItem("wishListItems");
      }

      return data.message;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Logout failed"));
    }
  }
);

// Get all vendors
export const getAllVendors = createAsyncThunk(
  "vendor/getAllVendors",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/vendors");
      return data.vendors;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to fetch vendors"));
    }
  }
);

// Get vendor info
export const getVendorInfo = createAsyncThunk(
  "vendor/getVendorInfo",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(`/api/vendors/get-vendor-info/${id}`);
      if (data?.vendor) setVendorInfoToLocalStorage(data.vendor);
      return data.vendor;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to fetch vendor info"));
    }
  }
);

// Update vendor information
export const updateVendorInformation = createAsyncThunk(
  "vendor/updateVendorInformation",
  async ({ name, description, address, phoneNumber, zipCode, email, id }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(
        "/api/vendors/update-vendor-info",
        { name, description, address, phoneNumber, zipCode, email, id },
        { withCredentials: true }
      );

      if (data?.vendor) setVendorInfoToLocalStorage(data.vendor);
      return data.vendor;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to update vendor information"));
    }
  }
);

// Update vendor avatar
export const updateVendorAvatar = createAsyncThunk(
  "vendor/updateVendorAvatar",
  async ({ id, avatar }, { rejectWithValue }) => {
    try {
      const formData = new FormData();
      formData.append("avatar", avatar);

      const response = await axiosInstance.put(`/api/vendors/update-avatar/${id}`, formData, {
        withCredentials: true,
      });

      return response.data.vendor;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Error updating avatar"));
    }
  }
);

// Fetch vendor info by ID
export const fetchVendorById = createAsyncThunk(
  "vendor/fetchVendorById",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(`/api/vendors/${id}`);
      if (data?.vendor) setVendorInfoToLocalStorage(data.vendor);
      return data.vendor;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to fetch vendor"));
    }
  }
);

// Get vendor statistics
export const getVendorStatistics = createAsyncThunk(
  "vendor/getVendorStatistics",
  async (vendorId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(`/api/vendors/${vendorId}/statistics`);
      return { vendorId, ...data };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to fetch statistics"));
    }
  }
);

// Create vendor bank info
export const createVendorBankInfo = createAsyncThunk(
  "vendor/createVendorBankInfo",
  async ({ bankDetails, vendorId }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(
        `/api/vendors/${vendorId}/bank-info`,
        bankDetails,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (data?.vendor) setVendorInfoToLocalStorage(data.vendor);
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to create bank info"));
    }
  }
);

// Update vendor bank info
export const updateVendorBankInfo = createAsyncThunk(
  "vendor/updateVendorBankInfo",
  async ({ bankDetails, vendorId }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(`/api/vendors/${vendorId}/bank-info`, bankDetails);
      if (data?.vendor) setVendorInfoToLocalStorage(data.vendor);
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to update bank info"));
    }
  }
);

// Fetch notification count
export const fetchVendorNotificationCount = createAsyncThunk(
  "vendor/fetchVendorNotificationCount",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/vendors/notifications/count", {
        withCredentials: true,
      });
      return data.count;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to fetch vendor notification count")
      );
    }
  }
);

// Fetch all vendor notifications
export const fetchVendorNotifications = createAsyncThunk(
  "vendor/fetchVendorNotifications",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/vendors/notifications", {
        withCredentials: true,
      });
      return data.notifications;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to fetch vendor notifications"));
    }
  }
);

// Mark vendor notification as read
export const markVendorNotificationAsRead = createAsyncThunk(
  "vendor/markVendorNotificationAsRead",
  async (id, { rejectWithValue }) => {
    try {
      await axiosInstance.put(
        `/api/vendors/notifications/${id}/read`,
        {},
        { withCredentials: true }
      );
      return id;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to mark vendor notification as read")
      );
    }
  }
);

// Delete vendor notification
export const deleteVendorNotification = createAsyncThunk(
  "vendor/deleteVendorNotification",
  async (id, { rejectWithValue }) => {
    try {
      await axiosInstance.delete(`/api/vendors/notifications/${id}`, {
        withCredentials: true,
      });
      return id;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "Failed to delete vendor notification"));
    }
  }
);

// ─────────────────────────────────────────────
// Initial State
// ─────────────────────────────────────────────
const initialState = {
  isLoading: false,
  vendorInfo: getVendorInfoFromLocalStorage(),
  vendors: [],
  vendorStatistics: {},
  notificationCount: 0,
  notifications: [],
  error: null,
  success: false,
  status: "idle",
};

// ─────────────────────────────────────────────
// Slice
// ─────────────────────────────────────────────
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
  },
  extraReducers: (builder) => {
    builder
      // Register
      .addCase(registerVendor.pending, (state) => {
        state.isLoading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(registerVendor.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendorInfo = action.payload.vendor;
        state.success = true;
        state.status = "succeeded";
      })
      .addCase(registerVendor.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
        state.success = false;
        state.status = "failed";
      })

      // Login
      .addCase(loginVendor.pending, (state) => {
        state.isLoading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(loginVendor.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendorInfo = action.payload.vendor;
        state.success = action.payload.success ?? true;
        state.status = "succeeded";
      })
      .addCase(loginVendor.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
        state.success = false;
        state.status = "failed";
      })

      // Forgot password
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

      // Reset password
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
        state.error = null;
      })
      .addCase(logoutVendor.fulfilled, (state) => {
        state.isLoading = false;
        state.vendorInfo = null;
        state.success = true;
      })
      .addCase(logoutVendor.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Get all vendors
      .addCase(getAllVendors.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getAllVendors.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendors = action.payload || [];
        state.success = true;
      })
      .addCase(getAllVendors.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
        state.success = false;
      })

      // Get vendor info
      .addCase(getVendorInfo.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getVendorInfo.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendorInfo = action.payload;
        state.success = true;
      })
      .addCase(getVendorInfo.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
        state.success = false;
      })

      // Update vendor info
      .addCase(updateVendorInformation.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateVendorInformation.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendorInfo = action.payload;
        state.success = true;
        state.status = "success";
      })
      .addCase(updateVendorInformation.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Update avatar
      .addCase(updateVendorAvatar.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateVendorAvatar.fulfilled, (state, action) => {
        state.isLoading = false;
        if (state.vendorInfo) {
          state.vendorInfo = { ...state.vendorInfo, avatar: action.payload.avatar };
          setVendorInfoToLocalStorage(state.vendorInfo);
        }
      })
      .addCase(updateVendorAvatar.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Fetch by ID
      .addCase(fetchVendorById.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchVendorById.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.vendorInfo = action.payload;
      })
      .addCase(fetchVendorById.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || action.error?.message;
      })

      // Statistics
      .addCase(getVendorStatistics.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getVendorStatistics.fulfilled, (state, action) => {
        state.isLoading = false;
        const { vendorId, productCount, averageRating, reviewCount } = action.payload;

        state.vendorStatistics[vendorId] = {
          productCount,
          averageRating,
          reviewCount,
        };
      })
      .addCase(getVendorStatistics.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Bank info
      .addCase(createVendorBankInfo.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createVendorBankInfo.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendorInfo = action.payload.vendor;
      })
      .addCase(createVendorBankInfo.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      .addCase(updateVendorBankInfo.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateVendorBankInfo.fulfilled, (state, action) => {
        state.isLoading = false;
        state.vendorInfo = action.payload.vendor || action.payload;
      })
      .addCase(updateVendorBankInfo.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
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
      });
  },
});

export const {
  clearVendorError,
  clearVendorSuccess,
  clearVendorState,
} = vendorSlice.actions;

export default vendorSlice.reducer;