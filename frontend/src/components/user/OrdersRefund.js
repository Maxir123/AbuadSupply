import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'next/router';
import Link from 'next/link';

// Icons
import { AiOutlineArrowRight } from 'react-icons/ai';
import { MdReceiptLong, MdOutlineMoneyOffCsred } from 'react-icons/md';

// MUI Components
import {
  Box,
  Typography,
  Chip,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  CardActions,
  Divider,
  Button,
  useMediaQuery,
  useTheme,
} from '@mui/material';

// Local imports
import { getUserAllOrders } from '@/redux/slices/orderSlice';
import Loader from '../vendor/layout/Loader';
import ProductTable from '../common/ProductTable'; // Ensure this exists in your directory

// Format Nigerian Naira
const formatNaira = (amount) => {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
  }).format(Number(amount) || 0);
};

// Status mapping configuration
const statusConfig = {
  refund_approved: { label: 'Refund Approved', color: 'success' },
  'Processing refund': { label: 'Processing Refund', color: 'warning' },
  refund_rejected: { label: 'Refund Rejected', color: 'error' },
  refunded: { label: 'Refunded', color: 'default' },
};

const OrdersRefund = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const { userInfo } = useSelector((state) => state.user);
  const { orders, isLoading, error } = useSelector((state) => state.orders);
  const [isClient, setIsClient] = useState(false);

  // Client-side hydration check & Auth redirect
  useEffect(() => {
    setIsClient(true);
    if (!userInfo || !userInfo.email) {
      router.push('/user/login');
    }
  }, [userInfo, router]);

  // Fetch orders strictly on mount or when userInfo changes
  useEffect(() => {
    if (userInfo?._id) {
      dispatch(getUserAllOrders(userInfo._id));
    }
  }, [dispatch, userInfo?._id]);

  if (!isClient || !userInfo) {
    return <Loader />;
  }

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress color="primary" size={40} thickness={4} />
      </Box>
    );
  }

  if (error) {
    return (
      <Box className="max-w-4xl mx-auto px-4 py-8">
        <Alert severity="error" sx={{ borderRadius: 2 }}>{error}</Alert>
      </Box>
    );
  }

  // Filter orders to show any order that is currently in a refund state
  const refundStatuses = ['refund_approved', 'Processing refund', 'refund_rejected', 'refunded'];
  const eligibleRefunds = orders?.filter((order) =>
    refundStatuses.includes(order.status)
  ) || [];

  // Desktop DataGrid Columns
  const columns = [
    {
      field: 'id',
      headerName: 'Order ID',
      minWidth: 150,
      flex: 0.7,
      renderCell: (params) => (
        <span className="font-mono text-sm font-medium text-gray-600">
          #{String(params.value).slice(-8).toUpperCase()}
        </span>
      ),
    },
    {
      field: 'status',
      headerName: 'Refund Status',
      minWidth: 160,
      flex: 0.8,
      renderCell: (params) => {
        const config = statusConfig[params.row.status] || { label: params.row.status, color: 'default' };
        return (
          <Chip 
            label={config.label} 
            size="small" 
            color={config.color} 
            sx={{ fontWeight: 600, letterSpacing: 0.5 }}
          />
        );
      },
    },
    {
      field: 'itemsQty',
      headerName: 'Items Qty',
      type: 'number',
      minWidth: 120,
      flex: 0.6,
      align: 'center',
      headerAlign: 'center',
    },
    {
      field: 'total',
      headerName: 'Total Amount',
      type: 'number',
      minWidth: 140,
      flex: 0.8,
      renderCell: (params) => (
        <span className="font-semibold text-gray-900">{formatNaira(params.value)}</span>
      ),
    },
    {
      field: 'action',
      flex: 0.5,
      minWidth: 100,
      headerName: '',
      sortable: false,
      align: 'right',
      renderCell: (params) => (
        <Link href={`/user/orders/track/${params.id}`} passHref>
          <Button
            variant="outlined"
            size="small"
            sx={{
              minWidth: 'auto',
              borderRadius: 2,
              padding: '6px 12px',
              textTransform: 'none',
              fontWeight: 600,
            }}
          >
            Track
          </Button>
        </Link>
      ),
    },
  ];

  const rows = eligibleRefunds.map((order) => ({
    id: order._id,
    itemsQty: order.items?.length || order.orderItems?.length || 0,
    total: order.totalPrice || 0,
    status: order.status,
  }));

  const hasRefunds = rows.length > 0;

  return (
    <div className="w-full bg-slate-50 min-h-screen py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-12 h-12 bg-blue-100/50 text-blue-600 rounded-xl shadow-sm border border-blue-100">
              <MdReceiptLong size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Refunds & Returns</h1>
              <p className="text-sm text-slate-500 mt-1">Track the status of your returned orders and refunds.</p>
            </div>
          </div>
          {hasRefunds && (
            <Chip 
              label={`${eligibleRefunds.length} Refund${eligibleRefunds.length !== 1 ? 's' : ''}`} 
              color="primary" 
              variant="outlined" 
              sx={{ fontWeight: 600, borderRadius: 2 }}
            />
          )}
        </div>

        {/* Content Container */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          {hasRefunds ? (
            <>
              {/* Desktop Table */}
              {!isMobile && (
                <div className="w-full">
                  <ProductTable
                    rows={rows}
                    columns={columns}
                    getRowId={(row) => row.id}
                  />
                </div>
              )}

              {/* Mobile Cards */}
              {isMobile && (
                <div className="p-4 space-y-4 bg-slate-50/50">
                  {rows.map((order) => {
                    const config = statusConfig[order.status] || { label: order.status, color: 'default' };
                    return (
                      <Card
                        key={order.id}
                        elevation={0}
                        sx={{
                          borderRadius: 3,
                          border: '1px solid',
                          borderColor: 'divider',
                          transition: 'all 0.2s ease-in-out',
                          '&:hover': {
                            borderColor: 'primary.main',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                          }
                        }}
                      >
                        <CardContent sx={{ pb: 2 }}>
                          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                            <Typography variant="subtitle2" color="text.secondary" sx={{ fontFamily: 'monospace', letterSpacing: 0.5 }}>
                              ORDER #{order.id.slice(-8).toUpperCase()}
                            </Typography>
                            <Chip label={config.label} size="small" color={config.color} sx={{ fontWeight: 600, fontSize: '0.7rem' }} />
                          </Box>
                          
                          <Box display="flex" justifyContent="space-between" alignItems="flex-end">
                            <Box>
                              <Typography variant="caption" color="text.secondary" display="block">
                                Items: {order.itemsQty}
                              </Typography>
                              <Typography variant="subtitle1" fontWeight="700" color="text.primary">
                                {formatNaira(order.total)}
                              </Typography>
                            </Box>
                          </Box>
                        </CardContent>
                        
                        <Divider sx={{ borderStyle: 'dashed' }} />
                        
                        <CardActions sx={{ px: 2, py: 1.5, bgcolor: '#fafafa' }}>
                          <Link href={`/user/orders/track/${order.id}`} passHref style={{ width: '100%' }}>
                            <Button
                              variant="text"
                              fullWidth
                              endIcon={<AiOutlineArrowRight />}
                              sx={{ textTransform: 'none', fontWeight: 600, color: 'text.primary' }}
                            >
                              View Details
                            </Button>
                          </Link>
                        </CardActions>
                      </Card>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            /* Empty State */
            <div className="flex flex-col items-center justify-center text-center py-16 px-4">
              <div className="flex items-center justify-center w-20 h-20 bg-slate-50 text-slate-300 rounded-full mb-5 border border-slate-100">
                <MdOutlineMoneyOffCsred size={40} />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-2">
                No active refunds
              </h3>
              <p className="text-slate-500 max-w-sm mx-auto mb-6 leading-relaxed">
                You don&apos;t have any refund requests at the moment. When an order is processed for a refund, you can track it here.
              </p>
              <Link href="/user/orders" passHref>
                <Button variant="contained" disableElevation sx={{ borderRadius: 2, textTransform: 'none', px: 4 }}>
                  View All Orders
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrdersRefund;