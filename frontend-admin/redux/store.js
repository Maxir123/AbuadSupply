import { configureStore } from '@reduxjs/toolkit';
import adminReducer from "./adminSlice";
import categoryReducer from './categorySlice';
import brandReducer from './brandSlice';
import siteSettingsReducer from './siteSettingsSlice';
import deliveryReducer from './slices/deliverySlice';
import superAdminReducer from './slices/superAdminSlice';
import financeReducer from './slices/financeSlice';

import { createWrapper } from 'next-redux-wrapper';

export function makeStore(preloadedState) {
  return configureStore({
    reducer: {
      admin: adminReducer,
      categories: categoryReducer,
      brands: brandReducer, 
      settings: siteSettingsReducer,
      delivery: deliveryReducer,
      superAdmin: superAdminReducer,
      finance: financeReducer,
    },
    preloadedState, // For server-side rendering
  });
}

export const wrapper = createWrapper(makeStore, { debug: false });

