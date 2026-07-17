import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

export const fetchPublicServices = createAsyncThunk(
  'services/fetchServices',
  async ({ category = '', page = 1, limit = 12 } = {}, { rejectWithValue }) => {
    try {
      const { data } = await axios.get(
        `/api/services?page=${page}&limit=${limit}${category ? `&category=${category}` : ''}`
      );
      return data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

export const fetchPublicServiceById = createAsyncThunk(
  'services/fetchServiceById',
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await axios.get(`/api/services/${id}`);
      return data.service;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

const serviceSlice = createSlice({
  name: 'services',
  initialState: {
    services: [],
    serviceDetails: null,
    loading: false,
    error: null,
    page: 1,
    pages: 1,
    total: 0,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Fetch multiple
      .addCase(fetchPublicServices.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchPublicServices.fulfilled, (state, action) => {
        state.loading = false;
        state.services = action.payload.services;
        state.page = action.payload.page;
        state.pages = action.payload.pages;
        state.total = action.payload.total;
        state.error = null;
      })
      .addCase(fetchPublicServices.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch single
      .addCase(fetchPublicServiceById.pending, (state) => {
        state.loading = true;
        state.serviceDetails = null;
      })
      .addCase(fetchPublicServiceById.fulfilled, (state, action) => {
        state.loading = false;
        state.serviceDetails = action.payload;
        state.error = null;
      })
      .addCase(fetchPublicServiceById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default serviceSlice.reducer;
