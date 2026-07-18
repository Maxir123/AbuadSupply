/**
 * superAdminSlice.js
 *
 * Isolated Redux slice for superadmin-only features.
 * Does NOT import from or modify adminSlice.js.
 */
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "@/utils/axiosInstance";

const authConfig = { withCredentials: true };

const getErrMsg = (error, fallback = "Request failed") =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;

// ─── Admin Management Thunks ──────────────────────────────────────────────────

export const fetchAllAdminAccounts = createAsyncThunk(
  "superAdmin/fetchAllAdmins",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/superadmin/admins", authConfig);
      return data.admins;
    } catch (error) {
      return rejectWithValue(getErrMsg(error, "Failed to fetch admins"));
    }
  }
);

export const createAdminAccount = createAsyncThunk(
  "superAdmin/createAdmin",
  async (adminData, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post("/api/superadmin/admins", adminData, {
        ...authConfig,
        headers: { "Content-Type": "application/json" },
      });
      return data; // { success, message, admin, invitationWarning? }
    } catch (error) {
      return rejectWithValue(getErrMsg(error, "Failed to create admin"));
    }
  }
);

export const updateAdminAccount = createAsyncThunk(
  "superAdmin/updateAdmin",
  async ({ id, updates }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(`/api/superadmin/admins/${id}`, updates, {
        ...authConfig,
        headers: { "Content-Type": "application/json" },
      });
      return data.admin;
    } catch (error) {
      return rejectWithValue(getErrMsg(error, "Failed to update admin"));
    }
  }
);

export const deactivateAdminAccount = createAsyncThunk(
  "superAdmin/deactivateAdmin",
  async (id, { rejectWithValue }) => {
    try {
      await axiosInstance.patch(`/api/superadmin/admins/${id}/deactivate`, {}, authConfig);
      return id;
    } catch (error) {
      return rejectWithValue(getErrMsg(error, "Failed to deactivate admin"));
    }
  }
);

// ─── Platform Banking Thunks ──────────────────────────────────────────────────

export const fetchPlatformBankInfo = createAsyncThunk(
  "superAdmin/fetchBankInfo",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/superadmin/bank-info", authConfig);
      return data.bankInfo; // may be null if not yet configured
    } catch (error) {
      return rejectWithValue(getErrMsg(error, "Failed to fetch bank info"));
    }
  }
);

export const updatePlatformBankInfo = createAsyncThunk(
  "superAdmin/updateBankInfo",
  async (bankData, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put("/api/superadmin/bank-info", bankData, {
        ...authConfig,
        headers: { "Content-Type": "application/json" },
      });
      return data.bankInfo;
    } catch (error) {
      return rejectWithValue(getErrMsg(error, "Failed to update bank info"));
    }
  }
);

// ─── Slice ────────────────────────────────────────────────────────────────────

const superAdminSlice = createSlice({
  name: "superAdmin",
  initialState: {
    admins: [],
    bankInfo: null,
    isLoading: false,
    error: null,
    message: null,
  },
  reducers: {
    clearSuperAdminMessage(state) {
      state.message = null;
    },
    clearSuperAdminError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchAllAdminAccounts
      .addCase(fetchAllAdminAccounts.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAllAdminAccounts.fulfilled, (state, action) => {
        state.isLoading = false;
        state.admins = action.payload;
      })
      .addCase(fetchAllAdminAccounts.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // createAdminAccount
      .addCase(createAdminAccount.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(createAdminAccount.fulfilled, (state, action) => {
        state.isLoading = false;
        state.admins.unshift(action.payload.admin);
        state.message = action.payload.message || "Admin created";
      })
      .addCase(createAdminAccount.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // updateAdminAccount
      .addCase(updateAdminAccount.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateAdminAccount.fulfilled, (state, action) => {
        state.isLoading = false;
        const updated = action.payload;
        state.admins = state.admins.map((a) => (a._id === updated._id ? updated : a));
        state.message = "Admin updated successfully";
      })
      .addCase(updateAdminAccount.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // deactivateAdminAccount
      .addCase(deactivateAdminAccount.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(deactivateAdminAccount.fulfilled, (state, action) => {
        state.isLoading = false;
        const id = action.payload;
        state.admins = state.admins.map((a) =>
          a._id === id ? { ...a, isActive: false } : a
        );
        state.message = "Admin deactivated";
      })
      .addCase(deactivateAdminAccount.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // fetchPlatformBankInfo
      .addCase(fetchPlatformBankInfo.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchPlatformBankInfo.fulfilled, (state, action) => {
        state.isLoading = false;
        state.bankInfo = action.payload;
      })
      .addCase(fetchPlatformBankInfo.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // updatePlatformBankInfo
      .addCase(updatePlatformBankInfo.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updatePlatformBankInfo.fulfilled, (state, action) => {
        state.isLoading = false;
        state.bankInfo = action.payload;
        state.message = "Platform bank info updated successfully";
      })
      .addCase(updatePlatformBankInfo.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const { clearSuperAdminMessage, clearSuperAdminError } = superAdminSlice.actions;
export default superAdminSlice.reducer;
