import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "@/utils/axiosInstance";

// Async Thunks
export const getFinanceSummary = createAsyncThunk(
  "finance/getFinanceSummary",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(
        "/api/admin/finance/summary",
        { withCredentials: true }
      );
      return data.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch finance summary"
      );
    }
  }
);

export const getWithdrawalRequests = createAsyncThunk(
  "finance/getWithdrawalRequests",
  async ({ page = 1, limit = 20, status = "all" }, { getState, rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(
        `/api/admin/finance/withdrawal-requests?page=${page}&limit=${limit}&status=${status}`,
        { withCredentials: true }
      );
      return data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch withdrawal requests"
      );
    }
  }
);

export const getLedger = createAsyncThunk(
  "finance/getLedger",
  async ({ page = 1, limit = 50, type = "all" }, { getState, rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(
        `/api/admin/finance/transactions?page=${page}&limit=${limit}&type=${type}`,
        { withCredentials: true }
      );
      return data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch ledger"
      );
    }
  }
);

export const approveWithdrawal = createAsyncThunk(
  "finance/approveWithdrawal",
  async (id, { getState, rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(
        `/api/admin/finance/withdrawals/${id}/approve`,
        {},
        { withCredentials: true }
      );
      return data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || "Failed to approve withdrawal"
      );
    }
  }
);

export const rejectWithdrawal = createAsyncThunk(
  "finance/rejectWithdrawal",
  async ({ id, reason }, { getState, rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(
        `/api/admin/finance/withdrawals/${id}/reject`,
        { reason },
        { withCredentials: true }
      );
      return data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to reject withdrawal"
      );
    }
  }
);

export const bulkApproveWithdrawals = createAsyncThunk(
  "finance/bulkApproveWithdrawals",
  async ({ ids }, { getState, rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(
        `/api/admin/finance/withdrawals/bulk-approve`,
        { ids },
        { withCredentials: true }
      );
      return data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to bulk approve withdrawals"
      );
    }
  }
);

export const forceReverseWithdrawal = createAsyncThunk(
  "finance/forceReverseWithdrawal",
  async ({ id, reason }, { getState, rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(
        `/api/admin/finance/withdrawals/${id}/force-reverse`,
        { reason },
        { withCredentials: true }
      );
      return data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to force reverse withdrawal"
      );
    }
  }
);

const initialState = {
  summary: {
    totalRevenue: 0,
    platformCommission: 0,
    pendingPayouts: 0,
    availableBalance: 0,
  },
  withdrawalRequests: [],
  withdrawalPagination: { page: 1, limit: 20, total: 0, pages: 0 },
  ledger: [],
  ledgerPagination: { page: 1, limit: 50, total: 0, pages: 0 },
  loading: false,
  error: null,
  successMessage: null,
};

const financeSlice = createSlice({
  name: "finance",
  initialState,
  reducers: {
    clearFinanceMessages(state) {
      state.error = null;
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Summary
      .addCase(getFinanceSummary.pending, (state) => {
        state.loading = true;
      })
      .addCase(getFinanceSummary.fulfilled, (state, action) => {
        state.loading = false;
        state.summary = action.payload;
      })
      .addCase(getFinanceSummary.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Withdrawal Requests
      .addCase(getWithdrawalRequests.pending, (state) => {
        state.loading = true;
      })
      .addCase(getWithdrawalRequests.fulfilled, (state, action) => {
        state.loading = false;
        state.withdrawalRequests = action.payload.data;
        state.withdrawalPagination = action.payload.pagination;
      })
      .addCase(getWithdrawalRequests.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Ledger
      .addCase(getLedger.pending, (state) => {
        state.loading = true;
      })
      .addCase(getLedger.fulfilled, (state, action) => {
        state.loading = false;
        state.ledger = action.payload.data;
        state.ledgerPagination = action.payload.pagination;
      })
      .addCase(getLedger.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Approve
      .addCase(approveWithdrawal.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(approveWithdrawal.fulfilled, (state, action) => {
        state.loading = false;
        state.successMessage = action.payload.message;
        // Update local status
        const reqIndex = state.withdrawalRequests.findIndex(r => r._id === action.payload.data._id);
        if (reqIndex !== -1) {
            state.withdrawalRequests[reqIndex] = action.payload.data;
        }
      })
      .addCase(approveWithdrawal.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Reject
      .addCase(rejectWithdrawal.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(rejectWithdrawal.fulfilled, (state, action) => {
        state.loading = false;
        state.successMessage = action.payload.message;
        const reqIndex = state.withdrawalRequests.findIndex(r => r._id === action.payload.data._id);
        if (reqIndex !== -1) {
            state.withdrawalRequests[reqIndex] = action.payload.data;
        }
      })
      .addCase(rejectWithdrawal.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Bulk Approve
      .addCase(bulkApproveWithdrawals.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(bulkApproveWithdrawals.fulfilled, (state, action) => {
        state.loading = false;
        state.successMessage = action.payload.message;
      })
      .addCase(bulkApproveWithdrawals.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Force Reverse
      .addCase(forceReverseWithdrawal.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(forceReverseWithdrawal.fulfilled, (state, action) => {
        state.loading = false;
        state.successMessage = action.payload.message;
        const reqIndex = state.withdrawalRequests.findIndex(r => r._id === action.payload.data._id);
        if (reqIndex !== -1) {
            state.withdrawalRequests[reqIndex] = action.payload.data;
        }
      })
      .addCase(forceReverseWithdrawal.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearFinanceMessages } = financeSlice.actions;
export default financeSlice.reducer;
