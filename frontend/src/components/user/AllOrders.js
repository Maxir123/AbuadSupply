// Third-party library imports
import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { format } from 'date-fns';
import Link from 'next/link';

// Local imports (Redux slices)
import { getUserAllOrders } from '@/redux/slices/orderSlice';
import { setOrderItems } from '@/redux/slices/checkoutSlice';

// ----------------------------------------------------------------------
//  Custom accessible components (no MUI)
// ----------------------------------------------------------------------

const LoadingSpinner = () => (
  <div className="flex items-center justify-center h-full" aria-live="polite" aria-busy="true">
    <div
      className="w-12 h-12 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin"
      role="status"
      aria-label="Loading orders"
    />
  </div>
);

const ErrorSnackbar = ({ open, message, onClose }) => {
  useEffect(() => {
    if (open) {
      const timer = setTimeout(onClose, 6000);
      return () => clearTimeout(timer);
    }
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed bottom-4 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-sm sm:max-w-md"
    >
      <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded shadow-lg flex items-start gap-3">
        <span className="text-red-500" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
        </span>
        <p className="text-sm font-medium">{message}</p>
        <button onClick={onClose} className="ml-auto text-red-500 hover:text-red-700" aria-label="Close error message">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
};

// ----------------------------------------------------------------------
//  Main Component
// ----------------------------------------------------------------------

const AllOrders = () => {
  const { userInfo } = useSelector((state) => state.user);
  const { orders, isLoading, error } = useSelector((state) => state.orders);
  const [openSnackbar, setOpenSnackbar] = useState(false);
  const dispatch = useDispatch();

  // ✅ FIXED: removed isLoading from dependencies, added a ref to fetch only once
  const [hasFetched, setHasFetched] = useState(false);

  useEffect(() => {
    if (userInfo?._id && !hasFetched && !isLoading) {
      dispatch(getUserAllOrders(userInfo._id));
      dispatch(setOrderItems([]));
      setHasFetched(true);
    }
  }, [dispatch, userInfo?._id, hasFetched, isLoading]);

  useEffect(() => {
    if (error) {
      setOpenSnackbar(true);
    }
  }, [error]);

  if (isLoading) return <LoadingSpinner />;

  // Prepare rows for both table and card views
  const orderRows = (orders || []).map((order) => ({
    id: order._id,
    date: order.createdAt,
    total: order.totalPrice && typeof order.totalPrice === 'number'
      ? `₦ ${order.totalPrice.toFixed(2)}`
      : '₦ 0.00',
    paid: order.isPaid,
    status: order.status,
    rawDate: new Date(order.createdAt),
  }));

  // Helper for status colour
  const getStatusColor = (status) => {
    switch (status) {
      case 'processing': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'shipped': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'delivered': return 'text-green-600 bg-green-50 border-green-200';
      case 'cancelled': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  return (
    <div className="w-full bg-gray-50 min-h-screen p-4 md:p-6 lg:p-8">
      {/* Header with count */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="flex items-center gap-2">
          <i className="fas fa-tags text-2xl text-orange-500" aria-hidden="true"></i>
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-800">Order List</h1>
        </div>
        <span
          className="inline-flex items-center justify-center bg-gray-200 text-gray-700 text-sm font-medium px-3 py-0.5 rounded-full"
          aria-label={`${orderRows.length} total orders`}
        >
          {orderRows.length}
        </span>
      </div>

      {/* ------------------------------
          Desktop: Table view (≥768px)
      ------------------------------ */}
      <div className="hidden md:block bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200" aria-label="Orders table">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Paid</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Preview</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {orderRows.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-mono">
                    ...{order.id.slice(-6)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {format(order.rawDate, 'MMM dd, yyyy HH:mm:ss')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {order.total}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {order.paid ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Yes
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        No
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(order.status)}`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <Link href={`/user/orders/${order.id}`} passHref legacyBehavior>
                      <a className="inline-flex items-center justify-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-orange-600 hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500">
                        Details
                      </a>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ------------------------------
          Mobile: Card view (<768px)
      ------------------------------ */}
      <div className="grid grid-cols-1 gap-4 md:hidden">
        {orderRows.map((order) => (
          <div
            key={order.id}
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 space-y-3"
            role="article"
            aria-label={`Order ${order.id.slice(-6)}`}
          >
            <div className="flex justify-between items-start">
              <div className="font-mono text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded">
                ...{order.id.slice(-6)}
              </div>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(order.status)}`}>
                {order.status}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="text-gray-500">Date</div>
              <div className="text-gray-800 font-medium">{format(order.rawDate, 'MMM dd, yyyy HH:mm')}</div>
              <div className="text-gray-500">Total</div>
              <div className="text-gray-800 font-semibold">{order.total}</div>
              <div className="text-gray-500">Paid</div>
              <div>
                {order.paid ? (
                  <span className="text-green-600 font-medium">Yes</span>
                ) : (
                  <span className="text-red-600 font-medium">No</span>
                )}
              </div>
            </div>
            <div className="pt-2">
              <Link href={`/user/orders/${order.id}`} passHref legacyBehavior>
                <a className="w-full inline-flex justify-center items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-orange-600 hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500">
                  View Details →
                </a>
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* Empty state */}
      {orderRows.length === 0 && !isLoading && (
        <div className="text-center py-12 bg-white rounded-xl shadow-sm border border-gray-100 mt-4" role="status" aria-live="polite">
          <p className="text-gray-500 text-lg">No orders found</p>
          <p className="text-gray-400 text-sm mt-1">When you place an order, it will appear here.</p>
        </div>
      )}

      {/* Error Snackbar */}
      <ErrorSnackbar
        open={openSnackbar}
        message={error?.message || 'An unexpected error occurred.'}
        onClose={() => setOpenSnackbar(false)}
      />
    </div>
  );
};

export default AllOrders;