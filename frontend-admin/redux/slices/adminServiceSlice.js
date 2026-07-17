import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosInstance from '@/utils/axiosInstance';
import { toast } from 'react-toastify';

export const fetchAdminServices = createAsyncThunk(
  'adminService/fetchServices',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get('/api/admin/services');
      return data.services;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message
      );
    }
  }
);

export const createAdminService = createAsyncThunk(
  'adminService/createService',
  async (serviceData, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post('/api/admin/services', serviceData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data.service;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message
      );
    }
  }
);

export const updateAdminService = createAsyncThunk(
  'adminService/updateService',
  async ({ id, serviceData }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(`/api/admin/services/${id}`, serviceData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data.service;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message
      );
    }
  }
);

export const deleteAdminService = createAsyncThunk(
  'adminService/deleteService',
  async (id, { rejectWithValue }) => {
    try {
      await axiosInstance.delete(`/api/admin/services/${id}`);
      return id;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message
      );
    }
  }
);

export const toggleServiceStatus = createAsyncThunk(
  'adminService/toggleStatus',
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.patch(`/api/admin/services/${id}/toggle`);
      return { id, isActive: data.isActive };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message
      );
    }
  }
);

const adminServiceSlice = createSlice({
  name: 'adminService',
  initialState: {
    services: [],
    loading: false,
    error: null,
    success: false,
  },
  reducers: {
    resetServiceStatus: (state) => {
      state.success = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch
      .addCase(fetchAdminServices.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchAdminServices.fulfilled, (state, action) => {
        state.loading = false;
        state.services = action.payload;
      })
      .addCase(fetchAdminServices.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Create
      .addCase(createAdminService.pending, (state) => {
        state.loading = true;
      })
      .addCase(createAdminService.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        state.services.unshift(action.payload);
        toast.success('Service created successfully');
      })
      .addCase(createAdminService.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        toast.error(action.payload || 'Error creating service');
      })
      // Update
      .addCase(updateAdminService.pending, (state) => {
        state.loading = true;
      })
      .addCase(updateAdminService.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        state.services = state.services.map((svc) =>
          svc._id === action.payload._id ? action.payload : svc
        );
        toast.success('Service updated successfully');
      })
      .addCase(updateAdminService.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        toast.error(action.payload || 'Error updating service');
      })
      // Delete
      .addCase(deleteAdminService.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteAdminService.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        state.services = state.services.filter((svc) => svc._id !== action.payload);
        toast.success('Service deleted successfully');
      })
      .addCase(deleteAdminService.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        toast.error(action.payload || 'Error deleting service');
      })
      // Toggle
      .addCase(toggleServiceStatus.fulfilled, (state, action) => {
        state.services = state.services.map((svc) =>
          svc._id === action.payload.id ? { ...svc, isActive: action.payload.isActive } : svc
        );
      });
  },
});

export const { resetServiceStatus } = adminServiceSlice.actions;
export default adminServiceSlice.reducer;
