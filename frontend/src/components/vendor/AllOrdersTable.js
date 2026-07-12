import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useDispatch, useSelector } from "react-redux";
import {
  AiOutlineDelete,
  AiOutlineEye,
  AiOutlineSearch,
} from "react-icons/ai";
import {
  Button,
  Select,
  Modal,
  Box,
  Typography,
  Divider,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
  FormControl,
  InputAdornment,
  TextField,
  Chip,
  Paper,
  useMediaQuery,
  useTheme,
  Card,
  CardContent,
  MenuItem,
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";

import {
  updateOrderStatus,
  fetchVendorOrders,
  fetchSingleOrder,
  deleteOrder,
} from "../../redux/slices/orderSlice";
import Loader from "./layout/Loader";

const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount || 0);
};

const getDisplayAddress = (shippingAddress) => {
  if (!shippingAddress) return "N/A";

  if (shippingAddress.deliveryType === "campus") {
    const hostel = shippingAddress.hostelName || "Campus Hostel";
    const room = shippingAddress.roomNumber ? `Room ${shippingAddress.roomNumber}` : "";
    const phone = shippingAddress.phoneNumber ? `Phone: ${shippingAddress.phoneNumber}` : "";

    return [hostel, room, phone].filter(Boolean).join(" • ");
  }

  const address = shippingAddress.address || "";
  const city = shippingAddress.city || "";
  const postalCode = shippingAddress.postalCode || "";
  const country = shippingAddress.country || "";

  return [address, city, postalCode, country].filter(Boolean).join(", ");
};

const MobileOrderCard = ({ order, onStatusChange, onDelete, onView }) => {
  const statusOptions = [
    { value: "pending_acceptance", label: "Pending Acceptance" },
    { value: "accepted", label: "Accepted" },
    { value: "processing", label: "Processing" },
    { value: "out_for_delivery", label: "Out for Delivery" },
    { value: "delivered", label: "Delivered" },
    { value: "completed", label: "Completed" },
    { value: "rejected_by_vendor", label: "Rejected" },
    { value: "cancelled", label: "Cancelled" },
    { value: "returned", label: "Returned" },
    { value: "refunded", label: "Refunded" },
  ];

  return (
    <Card
      sx={{
        mb: 2,
        borderRadius: 2,
        boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        "&:hover": { boxShadow: "0 2px 6px rgba(0,0,0,0.1)" },
      }}
    >
      <CardContent sx={{ p: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
          {order.image ? (
            <img src={order.image} alt="Item" style={{ width: 50, height: 50, objectFit: "cover", borderRadius: 8, marginRight: 16 }} />
          ) : (
            <Box sx={{ width: 50, height: 50, bgcolor: "grey.200", borderRadius: 2, marginRight: 2 }} />
          )}
          <Box>
            <Typography variant="subtitle1" fontWeight="bold">
              Order #{order.id.slice(-8)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Customer: {order.customerName}
            </Typography>
          </Box>
        </Box>

        <Typography variant="body2" color="text.secondary" gutterBottom>
          {order.address}
        </Typography>

        <Typography
          variant="body2"
          fontWeight="600"
          color="primary.main"
          gutterBottom
        >
          Total: {formatNaira(order.totalAmount)}
        </Typography>

        <FormControl fullWidth size="small" sx={{ mt: 1 }}>
          <Select
            value={order.status}
            onChange={(e) => onStatusChange(order.id, e.target.value)}
            sx={{ fontSize: "0.875rem" }}
          >
            {statusOptions.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end", mt: 2 }}>
          <Tooltip title="View Details">
            <IconButton size="small" color="primary" onClick={() => onView(order.id)}>
              <AiOutlineEye size={18} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete Order">
            <IconButton size="small" color="error" onClick={() => onDelete(order.id)}>
              <AiOutlineDelete size={18} />
            </IconButton>
          </Tooltip>
        </Box>
      </CardContent>
    </Card>
  );
};

const AllOrdersTable = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const dispatch = useDispatch();
  const { orders, isLoading, singleOrder } = useSelector((state) => state.orders);
  const { vendorInfo } = useSelector((state) => state.vendors);

  const [filteredOrders, setFilteredOrders] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [openModal, setOpenModal] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedOrderData, setSelectedOrderData] = useState(null);

  useEffect(() => {
    if (vendorInfo?._id) {
      dispatch(fetchVendorOrders(vendorInfo._id));
    }
  }, [dispatch, vendorInfo]);

  useEffect(() => {
    let filtered = [...(orders || [])];

    if (searchQuery) {
      const q = searchQuery.toLowerCase();

      filtered = filtered.filter((order) => {
        const customerName = order?.shippingAddress?.fullName?.toLowerCase() || "";
        const orderId = order?._id?.toLowerCase() || "";
        const status = order?.status?.toLowerCase() || "";
        const address = getDisplayAddress(order?.shippingAddress).toLowerCase();

        return (
          customerName.includes(q) ||
          orderId.includes(q) ||
          status.includes(q) ||
          address.includes(q)
        );
      });
    }

    setFilteredOrders(filtered);
  }, [orders, searchQuery]);

  const handleStatusChange = async (orderId, status) => {
    try {
      const result = await dispatch(
        updateOrderStatus({
          orderId,
          status,
          vendorId: vendorInfo?._id,
        })
      );

      if (result.type === "orders/updateOrderStatus/fulfilled") {
        toast.success(result.payload?.message || "Order status updated");
        dispatch(fetchVendorOrders(vendorInfo._id));
      } else {
        toast.error(result.payload?.message || "Failed to update order status");
      }
    } catch (error) {
      toast.error("An error occurred while updating the order status.");
    }
  };

  const handleDeleteConfirmation = (orderId) => {
    setSelectedOrderId(orderId);
    setOpenDeleteDialog(true);
  };

  const handleDeleteOrder = async () => {
    if (!selectedOrderId) return;

    try {
      const result = await dispatch(
        deleteOrder({ orderId: selectedOrderId, vendorId: vendorInfo?._id })
      );

      if (result.type === "orders/deleteOrder/fulfilled") {
        toast.success("Order deleted!");
        dispatch(fetchVendorOrders(vendorInfo._id));
      } else {
        toast.error(result.payload?.message || "Failed to delete order.");
      }
    } catch (error) {
      toast.error("An error occurred while deleting the order.");
    }

    setOpenDeleteDialog(false);
  };

  const handlePreviewClick = (orderId) => {
    const orderData = orders.find(o => o._id === orderId);
    setSelectedOrderData(orderData);
    setOpenModal(true);
  };

  const columns = [
    { 
      field: "image", 
      headerName: "Item Image", 
      minWidth: 100, 
      flex: 0.8,
      renderCell: (params) => (
        <Box sx={{ display: "flex", alignItems: "center" }}>
          {params.value ? (
            <img src={params.value} alt="Item" style={{ width: 45, height: 45, objectFit: "cover", borderRadius: 8 }} />
          ) : (
            <Box sx={{ width: 45, height: 45, bgcolor: "grey.200", borderRadius: 2 }} />
          )}
        </Box>
      ),
    },
    { field: "customerName", headerName: "Customer Name", minWidth: 180, flex: 1.2 },
    {
      field: "totalAmount",
      headerName: "Total Amount",
      minWidth: 140,
      flex: 1,
      renderCell: (params) => (
        <Typography fontWeight="600" color="primary.main">
          {formatNaira(params.row.totalAmount)}
        </Typography>
      ),
    },
    
    {
      field: "status",
      headerName: "Status",
      minWidth: 180,
      flex: 1,
      renderCell: ({ row }) => (
        <FormControl size="small" fullWidth>
          <Select
            value={row.status}
            onChange={(e) => handleStatusChange(row.id, e.target.value)}
            variant="outlined"
            sx={{ fontSize: "0.875rem" }}
          >
            <MenuItem value="pending_acceptance">Pending Acceptance</MenuItem>
            <MenuItem value="accepted">Accepted</MenuItem>
            <MenuItem value="processing">Processing</MenuItem>
            <MenuItem value="out_for_delivery">Out for Delivery</MenuItem>
            <MenuItem value="delivered">Delivered</MenuItem>
            <MenuItem value="completed">Completed</MenuItem>
            <MenuItem value="rejected_by_vendor">Rejected</MenuItem>
            <MenuItem value="cancelled">Cancelled</MenuItem>
            <MenuItem value="returned">Returned</MenuItem>
            <MenuItem value="refunded">Refunded</MenuItem>
          </Select>
        </FormControl>
      ),
    },
    {
      field: "actions",
      headerName: "Actions",
      minWidth: 120,
      flex: 0.8,
      sortable: false,
      renderCell: (params) => (
        <Box sx={{ display: "flex", gap: 1 }}>
          <Tooltip title="View Details">
            <IconButton
              color="primary"
              onClick={() => handlePreviewClick(params.row.id)}
              size="small"
            >
              <AiOutlineEye size={18} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete Order">
            <IconButton
              color="error"
              onClick={() => handleDeleteConfirmation(params.row.id)}
              size="small"
            >
              <AiOutlineDelete size={18} />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

    const rows = filteredOrders.map((order) => ({
      id: order._id,
      image: order.items && order.items.length > 0 ? order.items[0].image : "",
      customerName: order.shippingAddress?.fullName || "N/A",
      totalAmount: order.subtotal || 0,
      subtotal: order.subtotal || 0,
      address: getDisplayAddress(order.shippingAddress),
      status: order.status,
    }));

  if (isLoading) return <Loader />;

  return (
    <>
      <Box sx={{ p: { xs: 1, sm: 2, md: 3 }, bgcolor: "#f5f5f5", minHeight: "100vh" }}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, sm: 3 },
            mb: 2,
            borderRadius: 3,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 2,
            bgcolor: "white",
            border: "1px solid",
            borderColor: "grey.100",
            flexDirection: isMobile ? "column" : "row",
            textAlign: isMobile ? "center" : "left",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                bgcolor: "primary.light",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <i className="fas fa-box-open text-xl text-primary" />
            </Box>
            <Typography variant="h5" fontWeight="bold" color="text.primary">
              Orders
            </Typography>
            <Chip
              label={orders?.length || 0}
              size="small"
              color="primary"
              sx={{ ml: 1 }}
            />
          </Box>
          <Typography variant="body2" color="text.secondary">
            Manage all customer orders
          </Typography>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: { xs: 1.5, sm: 2 },
            mb: 2,
            borderRadius: 3,
            bgcolor: "white",
            border: "1px solid",
            borderColor: "grey.100",
          }}
        >
          <TextField
            fullWidth
            variant="outlined"
            placeholder="Search by order ID, customer name, status, or address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <AiOutlineSearch size={20} color="#9ca3af" />
                </InputAdornment>
              ),
              sx: { borderRadius: 2 },
            }}
          />
        </Paper>

        {isMobile ? (
          <Box sx={{ display: "flex", flexDirection: "column" }}>
            {filteredOrders.length === 0 ? (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ textAlign: "center", py: 4 }}
              >
                No orders found.
              </Typography>
            ) : (
              filteredOrders.map((order) => (
                <MobileOrderCard
                  key={order._id}
                  order={{
                    id: order._id,
                    image: order.items && order.items.length > 0 ? order.items[0].image : "",
                    customerName: order.shippingAddress?.fullName || "N/A",
                    totalAmount: order.subtotal || 0,
                    status: order.status,
                    address: getDisplayAddress(order.shippingAddress),
                  }}
                  onStatusChange={handleStatusChange}
                  onDelete={handleDeleteConfirmation}
                  onView={handlePreviewClick}
                />
              ))
            )}
          </Box>
        ) : (
          <Paper
            elevation={0}
            sx={{
              borderRadius: 3,
              overflow: "auto",
              border: "1px solid",
              borderColor: "grey.100",
              bgcolor: "white",
              width: "100%",
            }}
          >
            <Box sx={{ minWidth: "100%" }}>
              <DataGrid
                rows={rows}
                columns={columns}
                pageSize={10}
                rowsPerPageOptions={[10, 25, 50]}
                autoHeight
                disableSelectionOnClick
                sx={{
                  border: "none",
                  "& .MuiDataGrid-columnHeaders": {
                    backgroundColor: "#fafafa",
                    borderBottom: "1px solid #e5e7eb",
                    fontSize: "0.875rem",
                    fontWeight: 600,
                  },
                  "& .MuiDataGrid-cell": {
                    borderBottom: "1px solid #f3f4f6",
                    py: 1.5,
                  },
                  "& .MuiDataGrid-row:hover": {
                    backgroundColor: "#f9fafb",
                  },
                }}
              />
            </Box>
          </Paper>
        )}
      </Box>

      <Modal open={openModal} onClose={() => setOpenModal(false)} aria-labelledby="order-modal-title">
        <Box
          sx={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: { xs: "95%", sm: "80%", md: "70%" },
            maxHeight: "90vh",
            overflowY: "auto",
            bgcolor: "background.paper",
            boxShadow: 24,
            borderRadius: 3,
            p: { xs: 2, sm: 3, md: 4 },
          }}
        >
          <Typography
            id="order-modal-title"
            variant="h5"
            component="h2"
            fontWeight="bold"
            textAlign="center"
            mb={2}
          >
            Order Details
          </Typography>
          <Divider sx={{ mb: 3 }} />

          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: "100%" }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                  General Information
                </Typography>
                <Typography variant="body2" sx={{ wordBreak: "break-word" }}>
                  <strong>Order ID:</strong> {selectedOrderData?._id}
                </Typography>
                <Typography variant="body2" sx={{ mt: 1 }}>
                  <strong>Status:</strong>{" "}
                  <Chip
                    label={selectedOrderData?.status}
                    size="small"
                    color={
                      selectedOrderData?.status === "delivered"
                        ? "success"
                        : selectedOrderData?.status === "cancelled"
                        ? "error"
                        : "warning"
                    }
                  />
                </Typography>
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    <strong>Total Amount:</strong> {formatNaira(selectedOrderData?.subtotal || 0)}
                  </Typography>
                <Typography variant="body2" sx={{ mt: 1 }}>
                  <strong>Created At:</strong>{" "}
                  {selectedOrderData?.createdAt
                    ? new Date(selectedOrderData?.createdAt).toLocaleString()
                    : "N/A"}
                </Typography>
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: "100%" }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                  Shipping Address
                </Typography>
                <Typography variant="body2" sx={{ wordBreak: "break-word" }}>
                  <strong>Name:</strong> {selectedOrderData?.shippingAddress?.fullName || "N/A"}
                </Typography>
                <Typography variant="body2" sx={{ mt: 1 }}>
                  <strong>Delivery Type:</strong>{" "}
                  {selectedOrderData?.shippingAddress?.deliveryType === "campus"
                    ? "On Campus"
                    : "Off Campus"}
                </Typography>

                {selectedOrderData?.shippingAddress?.deliveryType === "campus" ? (
                  <>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      <strong>Hostel:</strong>{" "}
                      {selectedOrderData?.shippingAddress?.hostelName || "N/A"}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      <strong>Room Number:</strong>{" "}
                      {selectedOrderData?.shippingAddress?.roomNumber || "N/A"}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      <strong>Phone Number:</strong>{" "}
                      {selectedOrderData?.shippingAddress?.phoneNumber || "N/A"}
                    </Typography>
                  </>
                ) : (
                  <>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      <strong>Address:</strong>{" "}
                      {selectedOrderData?.shippingAddress?.address || "N/A"}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      <strong>City:</strong>{" "}
                      {selectedOrderData?.shippingAddress?.city || "N/A"}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      <strong>Postal Code:</strong>{" "}
                      {selectedOrderData?.shippingAddress?.postalCode || "N/A"}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      <strong>Country:</strong>{" "}
                      {selectedOrderData?.shippingAddress?.country || "N/A"}
                    </Typography>
                  </>
                )}
              </Paper>
            </Grid>

            <Grid item xs={12}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                  Order Items
                </Typography>
                {selectedOrderData?.items?.map((item, index) => (
                  <Box
                    key={index}
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      py: 1,
                      borderBottom:
                        index !== selectedOrderData?.items.length - 1 ? "1px solid #eee" : "none",
                      flexWrap: "wrap",
                      gap: 1,
                    }}
                  >
                    <Typography>
                      {item.name} <span style={{ color: "#666" }}>(x{item.quantity})</span>
                    </Typography>
                    <Typography fontWeight="500">
                      {formatNaira(item.price)}
                    </Typography>
                  </Box>
                ))}
              </Paper>
            </Grid>

            <Grid item xs={12}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                  Payment Information
                </Typography>
                <Typography variant="body2" sx={{ wordBreak: "break-word" }}>
                  <strong>Transaction ID:</strong>{" "}
                  {selectedOrderData?.paymentInfo?.transactionId || "N/A"}
                </Typography>
                <Typography variant="body2" sx={{ mt: 1 }}>
                  <strong>Status:</strong> {selectedOrderData?.paymentInfo?.status || "N/A"}
                </Typography>
                <Typography variant="body2" sx={{ mt: 1 }}>
                  <strong>Method:</strong> {selectedOrderData?.paymentInfo?.method || "N/A"}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <Divider sx={{ my: 3 }} />
          <Box display="flex" justifyContent="flex-end">
            <Button variant="contained" onClick={() => setOpenModal(false)}>
              Close
            </Button>
          </Box>
        </Box>
      </Modal>

      <Dialog
        open={openDeleteDialog}
        onClose={() => setOpenDeleteDialog(false)}
        PaperProps={{ sx: { borderRadius: 3, m: 2 } }}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontWeight: "bold" }}>Confirm Deletion</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete this order? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, flexDirection: isMobile ? "column" : "row", gap: 1 }}>
          <Button onClick={() => setOpenDeleteDialog(false)} color="inherit" fullWidth={isMobile}>
            Cancel
          </Button>
          <Button onClick={handleDeleteOrder} color="error" variant="contained" fullWidth={isMobile}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default AllOrdersTable;