/* eslint-disable @next/next/no-img-element */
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
        month: "short",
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

// ─── Status Config ─────────────────────────────────────────────────────────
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
    const baseSteps = ["pending", "processing", "shipped", "in_transit", "delivered"];
    const current = (order.status || "pending").toLowerCase();

    if (["cancelled", "refunded", "failed"].includes(current)) {
        return ["pending", current];
    }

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

    const items = order?.items || [];
    const calculatedItemsTotal = items.reduce((sum, item) => sum + ((item.price || 0) * (item.quantity || 1)), 0);
    const deliveryFee = order?.shippingCost ?? 0;
    const finalTotal = calculatedItemsTotal + deliveryFee;

    const paymentMethod = order?.paymentInfo?.method || order?.shippingMethod || "Not specified";
    const isPaid = FORCE_PAID || order?.isPaid;
    const paymentStatus = isPaid ? "Completed" : (order?.paymentInfo?.status || "Pending");
    const transactionId = order?.paymentInfo?.transactionId || order?.paymentInfo?.reference;

    const addressDisplay = useMemo(() => {
        const addr = order?.shippingAddress;
        if (!addr) return "Address not provided";
        if (addr.deliveryType === 'pickup') return "In-Store Pickup";
        if (addr.deliveryType === 'campus') {
            const parts = [
                addr.roomNumber ? `Room ${addr.roomNumber}` : null,
                addr.hostelName,
                addr.city,
                addr.state
            ].filter(Boolean);
            return parts.length ? parts.join(", ") : "Standard delivery";
        }
        return [addr.address, addr.city, addr.state, addr.country].filter(Boolean).join(", ");
    }, [order]);

    // ─── Loading State ──────────────────────────────────────────────────────
    if (!router.isReady || isLoading) {
        return (
            <Container maxWidth="lg" sx={{ py: { xs: 2, md: 4 } }}>
                <Stack spacing={{ xs: 2, md: 3 }}>
                    <Skeleton variant="rounded" height={50} width="60%" />
                    <Skeleton variant="rounded" height={100} />
                    <Skeleton variant="rounded" height={160} />
                </Stack>
            </Container>
        );
    }

    if (!order) {
        return (
            <Container maxWidth="lg" sx={{ py: { xs: 2, md: 4 } }}>
                <Alert severity="error" sx={{ borderRadius: 2 }}>
                    Order not found. Please check the order ID and try again.
                </Alert>
                <Button component={Link} href="/user/orders" startIcon={<ArrowBackIcon />} sx={{ mt: 2, textTransform: 'none' }}>
                    Back to Orders
                </Button>
            </Container>
        );
    }

    // ─── Render ─────────────────────────────────────────────────────────────
    return (
        <Container maxWidth="lg" sx={{ py: { xs: 1.5, sm: 2, md: 4 }, px: { xs: 1.5, sm: 3 } }}>
            {/* ── Header – compact ── */}
            <Stack
                direction={{ xs: "column", sm: "row" }}
                justifyContent="space-between"
                alignItems={{ xs: "flex-start", sm: "center" }}
                spacing={{ xs: 1.5, sm: 2 }}
                mb={{ xs: 2, sm: 3, md: 4 }}
            >
                <Stack direction="row" alignItems="center" spacing={{ xs: 1, sm: 1.5 }}>
                    <Avatar
                        sx={{
                            bgcolor: alpha(theme.palette.primary.main, 0.12),
                            color: "primary.main",
                            width: { xs: 36, sm: 48 },
                            height: { xs: 36, sm: 48 },
                        }}
                    >
                        <ShoppingBagIcon fontSize={window?.innerWidth < 600 ? "small" : "medium"} />
                    </Avatar>
                    <Box>
                        <Typography variant="h6" fontWeight="700" lineHeight={1.2} fontSize={{ xs: "1rem", sm: "1.25rem", md: "1.5rem" }}>
                            Order #{order?._id?.slice(-8)?.toUpperCase()}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" fontSize={{ xs: "0.65rem", sm: "0.75rem" }}>
                            Placed on {formatDate(order?.createdAt)}
                        </Typography>
                    </Box>
                </Stack>
                <Button
                    component={Link}
                    href="/user/orders"
                    startIcon={<ArrowBackIcon />}
                    variant="outlined"
                    size="small"
                    sx={{
                        borderRadius: 2,
                        textTransform: "none",
                        fontWeight: 600,
                        fontSize: { xs: "0.7rem", sm: "0.875rem" },
                        px: { xs: 1.5, sm: 2 },
                        py: { xs: 0.5, sm: 1 },
                        borderColor: 'divider'
                    }}
                >
                    Back to Orders
                </Button>
            </Stack>

            <Grid container spacing={{ xs: 2, sm: 3 }}>
                {/* ── Left Column ── */}
                <Grid item xs={12} md={8}>
                    {/* Status Card – compact */}
                    <Card elevation={0} sx={{ borderRadius: 2, border: `1px solid ${theme.palette.divider}`, mb: { xs: 2, sm: 3 } }}>
                        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                            <Stack
                                direction={{ xs: "column", sm: "row" }}
                                justifyContent="space-between"
                                alignItems={{ xs: "flex-start", sm: "center" }}
                                spacing={{ xs: 1, sm: 2 }}
                                mb={1.5}
                            >
                                <Stack direction="row" alignItems="center" spacing={{ xs: 1, sm: 1.5 }}>
                                    <Chip
                                        icon={STATUS_CONFIG[currentStatus]?.icon}
                                        label={STATUS_CONFIG[currentStatus]?.label || currentStatus}
                                        color={STATUS_CONFIG[currentStatus]?.color || "default"}
                                        size="small"
                                        sx={{ fontWeight: 600, fontSize: { xs: "0.6rem", sm: "0.75rem" } }}
                                    />
                                    <Typography variant="caption" color="text.secondary" fontSize={{ xs: "0.55rem", sm: "0.7rem" }}>
                                        Updated {formatDate(order?.updatedAt)}
                                    </Typography>
                                </Stack>
                                <Typography variant="caption" color="text.secondary" fontSize={{ xs: "0.55rem", sm: "0.7rem" }}>
                                    {progressValue === 100 ? "✅ Complete" : `⏳ ${progressValue}%`}
                                </Typography>
                            </Stack>

                            <LinearProgress
                                variant="determinate"
                                value={progressValue}
                                sx={{
                                    height: { xs: 4, sm: 6 },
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

                            {/* Timeline – compact */}
                            <Box sx={{ mt: 2 }}>
                                <Typography variant="subtitle2" fontWeight={600} color="text.secondary" fontSize={{ xs: "0.7rem", sm: "0.875rem" }} gutterBottom>
                                    Order Timeline
                                </Typography>
                                <Stack spacing={0} sx={{ position: "relative", pl: 1.5 }}>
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
                                                spacing={{ xs: 1, sm: 2 }}
                                                sx={{
                                                    opacity: isActive ? 1 : 0.5,
                                                    py: { xs: 0.8, sm: 1.2 },
                                                    position: "relative",
                                                    "&:not(:last-child)::after": {
                                                        content: '""',
                                                        position: "absolute",
                                                        left: { xs: 7, sm: 9 },
                                                        top: { xs: 28, sm: 36 },
                                                        bottom: 0,
                                                        width: 2,
                                                        bgcolor: isActive ? (isError ? theme.palette.error.main : theme.palette.primary.main) : theme.palette.divider,
                                                        borderRadius: 1,
                                                    },
                                                }}
                                            >
                                                <Box
                                                    sx={{
                                                        width: { xs: 16, sm: 20 },
                                                        height: { xs: 16, sm: 20 },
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
                                                                width: { xs: 8, sm: 10 },
                                                                height: { xs: 8, sm: 10 },
                                                                borderRadius: "50%",
                                                                bgcolor: isError ? theme.palette.error.main : theme.palette.primary.main,
                                                            }}
                                                        />
                                                    )}
                                                </Box>

                                                <Box sx={{ flex: 1 }}>
                                                    <Typography
                                                        variant="body2"
                                                        fontWeight={isCurrent ? 700 : 500}
                                                        color={isActive ? (isError ? "error.main" : "text.primary") : "text.secondary"}
                                                        fontSize={{ xs: "0.7rem", sm: "0.875rem" }}
                                                    >
                                                        {config.label}
                                                        {isCurrent && (
                                                            <Chip
                                                                label="Current"
                                                                size="small"
                                                                color={isError ? "error" : "primary"}
                                                                sx={{
                                                                    ml: { xs: 0.5, sm: 1.5 },
                                                                    height: { xs: 16, sm: 20 },
                                                                    fontSize: { xs: "0.45rem", sm: "0.6rem" },
                                                                    fontWeight: 700,
                                                                    textTransform: "uppercase",
                                                                }}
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

                    {/* Order Items – compact */}
                    <Card elevation={0} sx={{ borderRadius: 2, border: `1px solid ${theme.palette.divider}` }}>
                        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                            <Stack direction="row" alignItems="center" spacing={1} mb={1.5}>
                                <InventoryIcon fontSize="small" color="action" />
                                <Typography variant="subtitle2" fontWeight={600} fontSize={{ xs: "0.8rem", sm: "1rem" }}>
                                    Order Items ({items.length})
                                </Typography>
                            </Stack>
                            <Divider sx={{ mb: 1.5 }} />

                            <Stack spacing={{ xs: 1.5, sm: 2 }}>
                                {items.map((item, idx) => (
                                    <Stack
                                        key={item._id || idx}
                                        direction="row"
                                        alignItems="center"
                                        spacing={{ xs: 1.5, sm: 2 }}
                                        sx={{
                                            py: { xs: 0.8, sm: 1 },
                                            borderBottom: idx < items.length - 1 ? `1px solid ${theme.palette.divider}` : "none",
                                        }}
                                    >
                                        <Box
                                            sx={{
                                                width: { xs: 48, sm: 64 },
                                                height: { xs: 48, sm: 64 },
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
                                            <Typography variant="body2" fontWeight={700} noWrap fontSize={{ xs: "0.75rem", sm: "0.875rem" }}>
                                                {item?.name || "Product Item"}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary" fontSize={{ xs: "0.6rem", sm: "0.75rem" }}>
                                                Qty: {item?.quantity || 1} × {formatCurrency(item?.price)}
                                            </Typography>
                                        </Box>
                                        <Typography variant="body2" fontWeight={800} sx={{ flexShrink: 0, fontSize: { xs: "0.75rem", sm: "0.875rem" } }}>
                                            {formatCurrency((item?.price || 0) * (item?.quantity || 1))}
                                        </Typography>
                                    </Stack>
                                ))}
                            </Stack>

                            {/* Financial Totals – compact */}
                            <Divider sx={{ my: 1.5 }} />
                            <Stack spacing={0.5} alignItems="flex-end">
                                <Stack direction="row" justifyContent="space-between" sx={{ width: { xs: "100%", sm: 260 } }}>
                                    <Typography variant="body2" color="text.secondary" fontSize={{ xs: "0.7rem", sm: "0.875rem" }}>Subtotal</Typography>
                                    <Typography variant="body2" fontWeight={600} fontSize={{ xs: "0.7rem", sm: "0.875rem" }}>{formatCurrency(calculatedItemsTotal)}</Typography>
                                </Stack>
                                <Stack direction="row" justifyContent="space-between" sx={{ width: { xs: "100%", sm: 260 } }}>
                                    <Typography variant="body2" color="text.secondary" fontSize={{ xs: "0.7rem", sm: "0.875rem" }}>Delivery</Typography>
                                    <Typography variant="body2" color="success.main" fontWeight={600} fontSize={{ xs: "0.7rem", sm: "0.875rem" }}>{formatCurrency(deliveryFee)}</Typography>
                                </Stack>
                                <Stack
                                    direction="row"
                                    justifyContent="space-between"
                                    sx={{
                                        width: { xs: "100%", sm: 260 },
                                        pt: 1,
                                        mt: 0.5,
                                        borderTop: `2px dashed ${theme.palette.divider}`,
                                    }}
                                >
                                    <Typography variant="subtitle2" fontWeight={800} fontSize={{ xs: "0.8rem", sm: "1rem" }}>Total</Typography>
                                    <Typography variant="subtitle2" fontWeight={900} fontSize={{ xs: "0.8rem", sm: "1rem" }}>{formatCurrency(finalTotal)}</Typography>
                                </Stack>
                            </Stack>
                        </CardContent>
                    </Card>
                </Grid>

                {/* ── Right Column – compact ── */}
                <Grid item xs={12} md={4}>
                    <Stack spacing={{ xs: 2, sm: 3 }}>
                        {/* Delivery Info */}
                        <Card elevation={0} sx={{ borderRadius: 2, border: `1px solid ${theme.palette.divider}` }}>
                            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                                <Stack direction="row" alignItems="center" spacing={1} mb={1.5}>
                                    <LocationOnIcon fontSize="small" color="action" />
                                    <Typography variant="subtitle2" fontWeight={700} fontSize={{ xs: "0.75rem", sm: "0.875rem" }}>
                                        Delivery
                                    </Typography>
                                </Stack>
                                <Typography variant="body2" fontWeight={600} fontSize={{ xs: "0.75rem", sm: "0.875rem" }} gutterBottom>
                                    {order?.shippingAddress?.fullName || userInfo?.name || "Recipient"}
                                </Typography>
                                <Typography variant="body2" color="text.secondary" fontSize={{ xs: "0.7rem", sm: "0.875rem" }} sx={{ whiteSpace: "pre-line", lineHeight: 1.5 }}>
                                    {addressDisplay}
                                </Typography>
                                {order?.shippingAddress?.phone && (
                                    <Typography variant="body2" sx={{ mt: 1.5, fontWeight: 500, fontSize: { xs: "0.7rem", sm: "0.875rem" } }}>
                                        📞 {order.shippingAddress.phone}
                                    </Typography>
                                )}
                            </CardContent>
                        </Card>

                        {/* Payment Info */}
                        <Card elevation={0} sx={{ borderRadius: 2, border: `1px solid ${theme.palette.divider}` }}>
                            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                                <Stack direction="row" alignItems="center" spacing={1} mb={1.5}>
                                    <PaymentIcon fontSize="small" color="action" />
                                    <Typography variant="subtitle2" fontWeight={700} fontSize={{ xs: "0.75rem", sm: "0.875rem" }}>
                                        Payment
                                    </Typography>
                                </Stack>

                                <Box mb={1.5}>
                                    <Typography variant="caption" color="text.secondary" display="block" fontSize={{ xs: "0.6rem", sm: "0.75rem" }}>Method</Typography>
                                    <Typography variant="body2" fontWeight={600} fontSize={{ xs: "0.7rem", sm: "0.875rem" }} sx={{ textTransform: 'capitalize' }}>
                                        {paymentMethod.replace("_", " ")}
                                    </Typography>
                                </Box>

                                <Box mb={1.5}>
                                    <Typography variant="caption" color="text.secondary" display="block" fontSize={{ xs: "0.6rem", sm: "0.75rem" }}>Status</Typography>
                                    <Chip
                                        label={paymentStatus}
                                        size="small"
                                        color={paymentStatus === "Completed" ? "success" : "warning"}
                                        sx={{ mt: 0.5, fontWeight: 600, height: { xs: 18, sm: 20 }, fontSize: { xs: "0.55rem", sm: "0.75rem" } }}
                                    />
                                </Box>

                                {transactionId && (
                                    <Box>
                                        <Typography variant="caption" color="text.secondary" display="block" fontSize={{ xs: "0.6rem", sm: "0.75rem" }}>Reference</Typography>
                                        <Typography variant="body2" fontSize={{ xs: "0.6rem", sm: "0.75rem" }} sx={{ wordBreak: "break-all", fontFamily: "monospace" }}>
                                            {transactionId}
                                        </Typography>
                                    </Box>
                                )}
                            </CardContent>
                        </Card>

                        {/* Logistics Tracker */}
                        <Card elevation={0} sx={{ borderRadius: 2, border: `1px solid ${theme.palette.divider}` }}>
                            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                                <Stack direction="row" alignItems="center" spacing={1} mb={1}>
                                    <LocalShippingIcon fontSize="small" color="action" />
                                    <Typography variant="subtitle2" fontWeight={700} fontSize={{ xs: "0.75rem", sm: "0.875rem" }}>
                                        Logistics
                                    </Typography>
                                </Stack>
                                <Box>
                                    <Typography variant="caption" color="text.secondary" display="block" fontSize={{ xs: "0.6rem", sm: "0.75rem" }}>Tracking Number</Typography>
                                    <Typography variant="body2" fontWeight={600} fontSize={{ xs: "0.7rem", sm: "0.875rem" }} sx={{ fontFamily: 'monospace' }}>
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