import React, { useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/router";
import { getUserAllOrders } from "@/redux/slices/orderSlice";
import {
    Box,
    Typography,
    Button,
    Card,
    CardContent,
    Stack,
    Paper,
    Divider,
    Chip,
    Grid,
    Avatar,
    Skeleton,
    Alert,
    Container,
    LinearProgress,
    alpha,
    useTheme,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ShoppingBagIcon from "@mui/icons-material/ShoppingBag";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import PendingIcon from "@mui/icons-material/Pending";
import PaymentIcon from "@mui/icons-material/Payment";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import InventoryIcon from "@mui/icons-material/Inventory";
import Link from "next/link";

// Development toggle: force payments to completed (UI only)
const FORCE_PAID = true;

// ─── Helpers ────────────────────────────────────────────────────────────────
const formatDate = (dateString) => {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
};

const formatCurrency = (amount) => {
    if (amount == null) return "—";
    return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
};

// ─── Status Config (Aligned with Mongoose Enum) ─────────────────────────────
const STATUS_CONFIG = {
    pending: {
        label: "Pending",
        icon: <PendingIcon fontSize="small" />,
        color: "warning",
        progress: 10,
    },
    confirmed: {
        label: "Confirmed",
        icon: <PendingIcon fontSize="small" />,
        color: "info",
        progress: 20,
    },
    processing: {
        label: "Processing",
        icon: <InventoryIcon fontSize="small" />,
        color: "warning",
        progress: 35,
    },
    shipped: {
        label: "Shipped",
        icon: <LocalShippingIcon fontSize="small" />,
        color: "info",
        progress: 60,
    },
    in_transit: {
        label: "In Transit",
        icon: <LocalShippingIcon fontSize="small" />,
        color: "info",
        progress: 80,
    },
    delivered: {
        label: "Delivered",
        icon: <CheckCircleIcon fontSize="small" />,
        color: "success",
        progress: 100,
    },
    cancelled: {
        label: "Cancelled",
        icon: <CancelIcon fontSize="small" />,
        color: "error",
        progress: 0,
    },
    refunded: {
        label: "Refunded",
        icon: <PaymentIcon fontSize="small" />,
        color: "default",
        progress: 100,
    },
};

// ─── Dynamic Step Builder ──────────────────────────────────────────────────
const getOrderSteps = (order) => {
    if (!order) return [];
    
    // Core pipeline
    const baseSteps = ["pending", "processing", "shipped", "in_transit", "delivered"];
    const current = (order.status || "pending").toLowerCase();

    if (["cancelled", "refunded", "failed"].includes(current)) {
        return ["pending", current]; // Terminal states
    }

    // Return the timeline up to the current state
    const currentIndex = baseSteps.indexOf(current);
    if (currentIndex !== -1) {
        return baseSteps.slice(0, currentIndex + 1);
    }
    
    return ["pending", current]; 
};

// ─── Main Component ─────────────────────────────────────────────────────────
const TrackOrderPage = () => {
    const theme = useTheme();
    const dispatch = useDispatch();
    const router = useRouter();
    const { id } = router.query;

    const { orders, isLoading } = useSelector((state) => state.orders);
    const { userInfo } = useSelector((state) => state.user);

    useEffect(() => {
        if (userInfo?._id) {
            dispatch(getUserAllOrders(userInfo._id));
        }
    }, [dispatch, userInfo?._id]);

    const order = useMemo(
        () => orders?.find((o) => o._id === id),
        [orders, id]
    );

    // ─── Derived Schema Data ────────────────────────────────────────────────
    const orderSteps = useMemo(() => getOrderSteps(order), [order]);
    const currentStatus = (order?.status || "pending").toLowerCase();
    const currentStepIndex = Math.max(0, orderSteps.length - 1);

    const progressValue = useMemo(() => {
        const config = STATUS_CONFIG[currentStatus];
        if (!config) return 0;
        if (["cancelled", "failed", "refund_rejected"].includes(currentStatus)) return 0;
        if (["delivered", "refund_approved", "refunded"].includes(currentStatus)) return 100;
        return config.progress || 10;
    }, [currentStatus]);

    // Financials (With forced ₦1000 delivery fee)
    const items = order?.items || [];
    const calculatedItemsTotal = items.reduce((sum, item) => sum + ((item.price || 0) * (item.quantity || 1)), 0);
    const deliveryFee = 1000;
    const finalTotal = calculatedItemsTotal + deliveryFee;

    // Payment Logic (FORCE_PAID will mark as paid)
    const paymentMethod = order?.paymentInfo?.method || order?.shippingMethod || "Not specified";
    const isPaid = FORCE_PAID || order?.isPaid;  // forced payment override
    const paymentStatus = isPaid ? "Completed" : (order?.paymentInfo?.status || "Pending");
    const transactionId = order?.paymentInfo?.transactionId || order?.paymentInfo?.reference;

    // Delivery Address Logic
    const addressDisplay = useMemo(() => {
        const addr = order?.shippingAddress;
        if (!addr) return "Address not provided";

        if (addr.deliveryType === 'pickup') return "In-Store Pickup";
        if (addr.deliveryType === 'campus') {
            const parts = [
                addr.roomNumber ? `Room ${addr.roomNumber}` : null,
                addr.hostelName,
                addr.city || 'ABUAD Campus'
            ].filter(Boolean);
            return parts.length ? parts.join(", ") : "Campus delivery";
        }
        
        return [addr.address, addr.city, addr.state, addr.country].filter(Boolean).join(", ");
    }, [order]);

    // ─── Loading State ──────────────────────────────────────────────────────
    if (!router.isReady || isLoading) {
        return (
            <Container maxWidth="lg" sx={{ py: 4 }}>
                <Stack spacing={3}>
                    <Skeleton variant="rounded" height={60} width="40%" />
                    <Skeleton variant="rounded" height={120} />
                    <Skeleton variant="rounded" height={200} />
                </Stack>
            </Container>
        );
    }

    if (!order) {
        return (
            <Container maxWidth="lg" sx={{ py: 4 }}>
                <Alert severity="error" sx={{ borderRadius: 2 }}>
                    Order not found. Please check the order ID and try again.
                </Alert>
                <Button component={Link} href="/user/orders" startIcon={<ArrowBackIcon />} sx={{ mt: 2 }}>
                    Back to Orders
                </Button>
            </Container>
        );
    }

    // ─── Render ─────────────────────────────────────────────────────────────
    return (
        <Container maxWidth="lg" sx={{ py: { xs: 2, md: 4 } }}>
            {/* Header */}
            <Stack
                direction={{ xs: "column", sm: "row" }}
                justifyContent="space-between"
                alignItems={{ xs: "flex-start", sm: "center" }}
                spacing={2}
                mb={4}
            >
                <Stack direction="row" alignItems="center" spacing={1.5}>
                    <Avatar
                        sx={{
                            bgcolor: alpha(theme.palette.primary.main, 0.12),
                            color: "primary.main",
                            width: 48,
                            height: 48,
                        }}
                    >
                        <ShoppingBagIcon />
                    </Avatar>
                    <Box>
                        <Typography variant="h5" fontWeight="700" lineHeight={1.2}>
                            Order #{order?._id?.slice(-8)?.toUpperCase()}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Placed on {formatDate(order?.createdAt)}
                        </Typography>
                    </Box>
                </Stack>
                <Button
                    component={Link}
                    href="/user/orders"
                    startIcon={<ArrowBackIcon />}
                    variant="outlined"
                    sx={{ borderRadius: 2, textTransform: "none", fontWeight: 600, color: 'text.primary', borderColor: 'divider' }}
                >
                    Back to Orders
                </Button>
            </Stack>

            <Grid container spacing={3}>
                {/* Left Column: Timeline & Items */}
                <Grid item xs={12} md={8}>
                    
                    {/* Status Card */}
                    <Card elevation={0} sx={{ borderRadius: 3, border: `1px solid ${theme.palette.divider}`, mb: 3 }}>
                        <CardContent sx={{ p: 3 }}>
                            <Stack
                                direction={{ xs: "column", sm: "row" }}
                                justifyContent="space-between"
                                alignItems={{ xs: "flex-start", sm: "center" }}
                                spacing={2}
                                mb={2}
                            >
                                <Stack direction="row" alignItems="center" spacing={1.5}>
                                    <Chip
                                        icon={STATUS_CONFIG[currentStatus]?.icon}
                                        label={STATUS_CONFIG[currentStatus]?.label || currentStatus}
                                        color={STATUS_CONFIG[currentStatus]?.color || "default"}
                                        sx={{ fontWeight: 600, px: 0.5 }}
                                    />
                                    <Typography variant="caption" color="text.secondary">
                                        Updated {formatDate(order?.updatedAt)}
                                    </Typography>
                                </Stack>
                                <Typography variant="caption" color="text.secondary">
                                    {progressValue === 100 ? "✅ Complete" : `⏳ ${progressValue}% complete`}
                                </Typography>
                            </Stack>

                            <LinearProgress
                                variant="determinate"
                                value={progressValue}
                                sx={{
                                    height: 6,
                                    borderRadius: 3,
                                    bgcolor: theme.palette.grey[200],
                                    "& .MuiLinearProgress-bar": {
                                        borderRadius: 3,
                                        bgcolor: ["cancelled", "failed"].includes(currentStatus)
                                                ? theme.palette.error.main
                                                : progressValue === 100
                                                    ? theme.palette.success.main
                                                    : theme.palette.primary.main,
                                    },
                                }}
                            />

                            {/* Timeline List */}
                            <Box sx={{ mt: 3 }}>
                                <Typography variant="subtitle2" fontWeight={600} color="text.secondary" gutterBottom>
                                    Order Timeline
                                </Typography>
                                <Stack spacing={0} sx={{ position: "relative", pl: 2 }}>
                                    {orderSteps.map((statusKey, index) => {
                                        const isActive = index <= currentStepIndex;
                                        const isCurrent = index === currentStepIndex;
                                        const config = STATUS_CONFIG[statusKey] || STATUS_CONFIG.pending;
                                        const isError = ["cancelled", "failed"].includes(statusKey);

                                        return (
                                            <Stack
                                                key={statusKey}
                                                direction="row"
                                                alignItems="flex-start"
                                                spacing={2}
                                                sx={{
                                                    opacity: isActive ? 1 : 0.5,
                                                    py: 1.2,
                                                    position: "relative",
                                                    "&:not(:last-child)::after": {
                                                        content: '""',
                                                        position: "absolute",
                                                        left: 9,
                                                        top: 36,
                                                        bottom: 0,
                                                        width: 2,
                                                        bgcolor: isActive ? (isError ? theme.palette.error.main : theme.palette.primary.main) : theme.palette.divider,
                                                        borderRadius: 1,
                                                    },
                                                }}
                                            >
                                                {/* Connecting Dot */}
                                                <Box
                                                    sx={{
                                                        width: 20,
                                                        height: 20,
                                                        borderRadius: "50%",
                                                        display: "flex",
                                                        alignItems: "center",
                                                        justifyContent: "center",
                                                        flexShrink: 0,
                                                        mt: 0.5,
                                                        border: `2px solid ${isActive ? (isError ? theme.palette.error.main : theme.palette.primary.main) : theme.palette.divider}`,
                                                        bgcolor: isActive ? (isError ? alpha(theme.palette.error.main, 0.08) : alpha(theme.palette.primary.main, 0.08)) : "transparent",
                                                    }}
                                                >
                                                    {isActive && (
                                                        <Box
                                                            sx={{
                                                                width: 10,
                                                                height: 10,
                                                                borderRadius: "50%",
                                                                bgcolor: isError ? theme.palette.error.main : theme.palette.primary.main,
                                                            }}
                                                        />
                                                    )}
                                                </Box>

                                                {/* Label Information */}
                                                <Box sx={{ flex: 1 }}>
                                                    <Typography
                                                        variant="body2"
                                                        fontWeight={isCurrent ? 700 : 500}
                                                        color={isActive ? (isError ? "error.main" : "text.primary") : "text.secondary"}
                                                    >
                                                        {config.label}
                                                        {isCurrent && (
                                                            <Chip
                                                                label="Current Stage"
                                                                size="small"
                                                                color={isError ? "error" : "primary"}
                                                                sx={{ ml: 1.5, height: 20, fontSize: "0.6rem", fontWeight: 700, textTransform: "uppercase" }}
                                                            />
                                                        )}
                                                    </Typography>
                                                </Box>
                                            </Stack>
                                        );
                                    })}
                                </Stack>
                            </Box>
                        </CardContent>
                    </Card>

                    {/* Order Items Listing */}
                    <Card elevation={0} sx={{ borderRadius: 3, border: `1px solid ${theme.palette.divider}` }}>
                        <CardContent sx={{ p: 3 }}>
                            <Stack direction="row" alignItems="center" spacing={1} mb={2}>
                                <InventoryIcon fontSize="small" color="action" />
                                <Typography variant="subtitle1" fontWeight={600}>
                                    Order Items ({items.length})
                                </Typography>
                            </Stack>
                            <Divider sx={{ mb: 2 }} />
                            
                            <Stack spacing={2}>
                                {items.map((item, idx) => (
                                    <Stack
                                        key={item._id || idx}
                                        direction="row"
                                        alignItems="center"
                                        spacing={2}
                                        sx={{
                                            py: 1,
                                            borderBottom: idx < items.length - 1 ? `1px solid ${theme.palette.divider}` : "none",
                                        }}
                                    >
                                        <Box
                                            sx={{
                                                width: 64,
                                                height: 64,
                                                borderRadius: 2,
                                                overflow: "hidden",
                                                flexShrink: 0,
                                                bgcolor: theme.palette.grey[100],
                                            }}
                                        >
                                            <img
                                                src={item?.image || 'https://placehold.co/100x100?text=Product'}
                                                alt={item.name}
                                                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                            />
                                        </Box>
                                        <Box sx={{ flex: 1, minWidth: 0 }}>
                                            <Typography variant="body2" fontWeight={700} noWrap>
                                                {item?.name || "Product Item"}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                Qty: {item?.quantity || 1} × {formatCurrency(item?.price)}
                                            </Typography>
                                        </Box>
                                        <Typography variant="body2" fontWeight={800} sx={{ flexShrink: 0 }}>
                                            {formatCurrency((item?.price || 0) * (item?.quantity || 1))}
                                        </Typography>
                                    </Stack>
                                ))}
                            </Stack>

                            {/* Financial Totals */}
                            <Divider sx={{ my: 2 }} />
                            <Stack spacing={1} alignItems="flex-end">
                                <Stack direction="row" justifyContent="space-between" sx={{ width: { xs: "100%", sm: 260 } }}>
                                    <Typography variant="body2" color="text.secondary">Subtotal</Typography>
                                    <Typography variant="body2" fontWeight={600}>{formatCurrency(calculatedItemsTotal)}</Typography>
                                </Stack>
                                <Stack direction="row" justifyContent="space-between" sx={{ width: { xs: "100%", sm: 260 } }}>
                                    <Typography variant="body2" color="text.secondary">Logistics & Delivery</Typography>
                                    <Typography variant="body2" color="success.main" fontWeight={600}>{formatCurrency(deliveryFee)}</Typography>
                                </Stack>
                                <Stack
                                    direction="row"
                                    justifyContent="space-between"
                                    sx={{
                                        width: { xs: "100%", sm: 260 },
                                        pt: 1.5,
                                        mt: 1,
                                        borderTop: `2px dashed ${theme.palette.divider}`,
                                    }}
                                >
                                    <Typography variant="subtitle1" fontWeight={800}>Total Amount</Typography>
                                    <Typography variant="subtitle1" fontWeight={900}>{formatCurrency(finalTotal)}</Typography>
                                </Stack>
                            </Stack>
                        </CardContent>
                    </Card>
                </Grid>

                {/* Right Column: Information Cards */}
                <Grid item xs={12} md={4}>
                    <Stack spacing={3}>
                        
                        {/* Shipping Metadata */}
                        <Card elevation={0} sx={{ borderRadius: 3, border: `1px solid ${theme.palette.divider}` }}>
                            <CardContent sx={{ p: 3 }}>
                                <Stack direction="row" alignItems="center" spacing={1} mb={2}>
                                    <LocationOnIcon fontSize="small" color="action" />
                                    <Typography variant="subtitle2" fontWeight={700}>
                                        Delivery Information
                                    </Typography>
                                </Stack>
                                <Typography variant="body2" fontWeight={600} gutterBottom>
                                    {order?.shippingAddress?.fullName || userInfo?.name || "Recipient"}
                                </Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "pre-line", lineHeight: 1.6 }}>
                                    {addressDisplay}
                                </Typography>
                                {order?.shippingAddress?.phone && (
                                    <Typography variant="body2" sx={{ mt: 1.5, fontWeight: 500, color: 'text.primary' }}>
                                        📞 {order.shippingAddress.phone}
                                    </Typography>
                                )}
                            </CardContent>
                        </Card>

                        {/* Payment & Logistics Metadata */}
                        <Card elevation={0} sx={{ borderRadius: 3, border: `1px solid ${theme.palette.divider}` }}>
                            <CardContent sx={{ p: 3 }}>
                                <Stack direction="row" alignItems="center" spacing={1} mb={2}>
                                    <PaymentIcon fontSize="small" color="action" />
                                    <Typography variant="subtitle2" fontWeight={700}>
                                        Payment Details
                                    </Typography>
                                </Stack>
                                
                                <Box mb={2}>
                                    <Typography variant="caption" color="text.secondary" display="block">Method</Typography>
                                    <Typography variant="body2" fontWeight={600} sx={{ textTransform: 'capitalize' }}>
                                        {paymentMethod.replace("_", " ")}
                                    </Typography>
                                </Box>
                                
                                <Box mb={2}>
                                    <Typography variant="caption" color="text.secondary" display="block">Status</Typography>
                                    <Chip 
                                        label={paymentStatus} 
                                        size="small" 
                                        color={paymentStatus === "Completed" ? "success" : "warning"} 
                                        sx={{ mt: 0.5, fontWeight: 600, height: 20 }} 
                                    />
                                </Box>

                                {transactionId && (
                                    <Box>
                                        <Typography variant="caption" color="text.secondary" display="block">Reference</Typography>
                                        <Typography variant="body2" sx={{ wordBreak: "break-all", fontFamily: "monospace" }}>
                                            {transactionId}
                                        </Typography>
                                    </Box>
                                )}
                            </CardContent>
                        </Card>

                        {/* Logistics Tracker */}
                        <Card elevation={0} sx={{ borderRadius: 3, border: `1px solid ${theme.palette.divider}` }}>
                            <CardContent sx={{ p: 3 }}>
                                <Stack direction="row" alignItems="center" spacing={1} mb={1.5}>
                                    <LocalShippingIcon fontSize="small" color="action" />
                                    <Typography variant="subtitle2" fontWeight={700}>
                                        Logistics
                                    </Typography>
                                </Stack>
                                <Box mb={1}>
                                    <Typography variant="caption" color="text.secondary" display="block">Tracking Number</Typography>
                                    <Typography variant="body2" fontWeight={600} sx={{ fontFamily: 'monospace' }}>
                                        {order?.trackingNumber || order?.trackingId || "Awaiting Assignment"}
                                    </Typography>
                                </Box>
                            </CardContent>
                        </Card>
                        
                    </Stack>
                </Grid>
            </Grid>
        </Container>
    );
};

export default TrackOrderPage;
