import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosInstance from '@/utils/axiosInstance';
import { toast } from 'react-toastify';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Fetch all delivery personnel
export const fetchDeliveryPersonnel = createAsyncThunk(
  'delivery/fetchDeliveryPersonnel',
  async (_, { getState, rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(`/api/delivery-personnel`);
      return data.deliveryPersonnel;
    } catch (error) {
      return rejectWithValue(
        error.response && error.response.data.message
          ? error.response.data.message
          : error.message
      );
    }
  }
);

// Create delivery person
export const createDeliveryPerson = createAsyncThunk(
  'delivery/createDeliveryPerson',
  async (personData, { getState, rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(`/api/delivery-personnel`, personData);
      return data;
    } catch (error) {
      return rejectWithValue(
        error.response && error.response.data.message
          ? error.response.data.message
          : error.message
      );
    }
  }
);

// Update delivery person
export const updateDeliveryPerson = createAsyncThunk(
  'delivery/updateDeliveryPerson',
  async ({ id, personData }, { getState, rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(`/api/delivery-personnel/${id}`, personData);
      return data;
    } catch (error) {
      return rejectWithValue(
        error.response && error.response.data.message
          ? error.response.data.message
          : error.message
      );
    }
  }
);

// Delete delivery person
export const deleteDeliveryPerson = createAsyncThunk(
  'delivery/deleteDeliveryPerson',
  async (id, { getState, rejectWithValue }) => {
    try {
      await axiosInstance.delete(`/api/delivery-personnel/${id}`);
      return id;
    } catch (error) {
      return rejectWithValue(
        error.response && error.response.data.message
          ? error.response.data.message
          : error.message
      );
    }
  }
);

const deliverySlice = createSlice({
  name: 'delivery',
  initialState: {
    deliveryPersonnel: [],
    loading: false,
    error: null,
    success: false,
  },
  reducers: {
    resetDeliveryStatus: (state) => {
      state.success = false;
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch
      .addCase(fetchDeliveryPersonnel.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchDeliveryPersonnel.fulfilled, (state, action) => {
        state.loading = false;
        state.deliveryPersonnel = action.payload;
      })
      .addCase(fetchDeliveryPersonnel.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Create
      .addCase(createDeliveryPerson.pending, (state) => {
        state.loading = true;
      })
      .addCase(createDeliveryPerson.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        state.deliveryPersonnel.unshift(action.payload);
        toast.success('Delivery person created successfully');
      })
      .addCase(createDeliveryPerson.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        toast.error(action.payload || 'Error creating delivery person');
      })
      // Update
      .addCase(updateDeliveryPerson.pending, (state) => {
        state.loading = true;
      })
      .addCase(updateDeliveryPerson.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        state.deliveryPersonnel = state.deliveryPersonnel.map(person => 
          person._id === action.payload._id ? action.payload : person
        );
        toast.success('Delivery person updated successfully');
      })
      .addCase(updateDeliveryPerson.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        toast.error(action.payload || 'Error updating delivery person');
      })
      // Delete
      .addCase(deleteDeliveryPerson.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteDeliveryPerson.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        state.deliveryPersonnel = state.deliveryPersonnel.filter(person => person._id !== action.payload);
        toast.success('Delivery person removed successfully');
      })
      .addCase(deleteDeliveryPerson.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        toast.error(action.payload || 'Error deleting delivery person');
      });
  }
});

export const { resetDeliveryStatus } = deliverySlice.actions;
export default deliverySlice.reducer;
