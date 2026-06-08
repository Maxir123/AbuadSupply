import React, { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Box,
  Paper,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  Divider,
  useMediaQuery,
  useTheme,
  Alert,
  AlertTitle,
  LinearProgress,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  Chip,
  Badge,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import {
  FaClock,
  FaCrown,
  FaIdCard,
  FaStar,
  FaStarHalfAlt,
  FaSyncAlt,
} from "react-icons/fa";
import { MdPayment, MdVerified, MdNotifications } from "react-icons/md";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import Link from "next/link";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import axiosInstance from "@/utils/axiosInstance";
import { fetchVendorProfile } from "@/redux/slices/vendorSlice";

// ================= Helpers =================
const formatNaira = (amount) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount || 0);

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString("en-NG", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "N/A";

const daysRemaining = (expiresAt) => {
  if (!expiresAt) return null;
  const diff = new Date(expiresAt) - new Date();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
};

// ================= Sub-components =================
const StatusChip = ({ label, color, icon }) => (
  <Box
    sx={{
      display: "inline-flex",
      alignItems: "center",
      gap: 0.7,
      px: 1.5,
      py: 0.5,
      borderRadius: 99,
      fontSize: "0.72rem",
      fontWeight: 700,
      bgcolor: `${color}18`,
      color,
      border: `1px solid ${color}30`,
    }}
  >
    {icon} {label}
  </Box>
);

const SubscriptionBar = ({ expiresAt }) => {
  const days = daysRemaining(expiresAt);
  if (days === null) return null;

  const pct = Math.min(100, (days / 30) * 100);
  const barColor = days <= 7 ? "#ef4444" : days <= 14 ? "#f59e0b" : "#10b981";

  return (
    <Box sx={{ mt: 1 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
        <Typography variant="caption" color="text.secondary">
          Subscription remaining
        </Typography>
        <Typography variant="caption" fontWeight={700} color={barColor}>
          {days} day{days !== 1 ? "s" : ""} left
        </Typography>
      </Box>
      <LinearProgress
        variant="determinate"
        value={pct}
        sx={{
          height: 7,
          borderRadius: 4,
          bgcolor: "#f1f5f9",
          "& .MuiLinearProgress-bar": {
            bgcolor: barColor,
            borderRadius: 4,
          },
        }}
      />
      {days <= 7 && (
        <Typography
          variant="caption"
          color="error"
          sx={{ mt: 0.5, display: "block" }}
        >
          ⚠️ Renew soon to keep selling.
        </Typography>
      )}
    </Box>
  );
};

// ================= Main Component =================
const DashboardHero = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const dispatch = useDispatch();
  const { vendorInfo } = useSelector((state) => state.vendors);

  // Subscription & payment
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);

  // Analytics state
  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [period, setPeriod] = useState("day");
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d;
  });
  const [endDate, setEndDate] = useState(new Date());

  // Fetch vendor profile
  useEffect(() => {
    const loadProfile = async () => {
      try {
        await dispatch(fetchVendorProfile()).unwrap();
      } catch (err) {
        console.error("Failed to refresh vendor profile", err);
      } finally {
        setLoadingProfile(false);
      }
    };
    loadProfile();
  }, [dispatch]);

  // Fetch analytics with date filters
  const fetchAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    try {
      const params = {
        period,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      };
      const { data } = await axiosInstance.get("/api/vendors/sales-analytics", {
        params,
        withCredentials: true,
      });
      if (data?.success) {
        setAnalytics(data);
      }
    } catch (err) {
      console.error("Failed to fetch analytics", err);
    } finally {
      setLoadingAnalytics(false);
    }
  }, [period, startDate, endDate]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  // Derived status
  const approvalStatus = vendorInfo?.status || "pending";
  const sub = vendorInfo?.subscription || {};
  const subStatus = sub.status || "inactive";
  const isApproved = approvalStatus === "approved";
  const isRejected = approvalStatus === "rejected";
  const isPending = approvalStatus === "pending";
  const canSell = isApproved && subStatus === "active" && !vendorInfo?.isBlocked;

  // Handle subscription payment
  const handleSubscribe = async () => {
    if (!vendorInfo?._id) return;
    setPaymentLoading(true);
    try {
      const { data } = await axiosInstance.post(
        `/api/vendors/${vendorInfo._id}/subscribe`,
        {},
        { withCredentials: true }
      );
      window.location.href = data.paymentUrl;
    } catch (err) {
      console.error("Subscription error:", err);
      alert(err?.response?.data?.error || "Could not initiate payment. Try again.");
    } finally {
      setPaymentLoading(false);
    }
  };

  if (loadingProfile) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  // ----- BLOCKED -----
  if (vendorInfo?.isBlocked) {
    return (
      <Box sx={{ p: { xs: 2, md: 4 }, bgcolor: "#f5f5f5", minHeight: "100vh" }}>
        <Alert severity="error" sx={{ borderRadius: 3 }}>
          <AlertTitle sx={{ fontWeight: 700 }}>Account Suspended</AlertTitle>
          Your vendor account has been suspended. Please contact support.
        </Alert>
      </Box>
    );
  }

  // ----- PENDING – fee not paid -----
  if (isPending && !vendorInfo?.registrationFeePaid) {
    return (
      <Box sx={{ p: { xs: 2, md: 4 }, bgcolor: "#f5f5f5", minHeight: "100vh" }}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, md: 5 },
            borderRadius: 3,
            textAlign: "center",
            border: "1px solid #e2e8f0",
          }}
        >
          <Box sx={{ fontSize: 56, mb: 2 }}>💳</Box>
          <Typography variant="h5" fontWeight={700} mb={1}>
            Complete Your Registration
          </Typography>
          <Typography color="text.secondary" mb={3} maxWidth={460} mx="auto">
            Your application has been submitted. Pay the one-time registration fee of{" "}
            <strong>₦25,000</strong> to proceed.
          </Typography>
          <Link href={`/vendor/pay-registration?vendorId=${vendorInfo?._id}`}>
            <Button
              variant="contained"
              size="large"
              sx={{ borderRadius: 2, textTransform: "none", px: 4 }}
            >
              Pay {formatNaira(25000)} via Paystack
            </Button>
          </Link>
        </Paper>
      </Box>
    );
  }

  // ----- PENDING – fee paid, awaiting admin review -----
  if (isPending && vendorInfo?.registrationFeePaid) {
    return (
      <Box sx={{ p: { xs: 2, md: 4 }, bgcolor: "#f5f5f5", minHeight: "100vh" }}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, md: 5 },
            borderRadius: 3,
            textAlign: "center",
            border: "1px solid #e2e8f0",
          }}
        >
          <Box sx={{ fontSize: 56, mb: 2 }}>🕐</Box>
          <Typography variant="h5" fontWeight={700} mb={1}>
            Application Under Review
          </Typography>
          <Typography color="text.secondary" mb={3}>
            Your registration fee has been confirmed. Admin is reviewing your student
            ID. You&apos;ll receive an email once approved.
          </Typography>
          <Box
            sx={{ display: "flex", justifyContent: "center", gap: 2, flexWrap: "wrap" }}
          >
            <StatusChip
              label="Fee Paid ✓"
              color="#10b981"
              icon={<MdVerified size={12} />}
            />
            <StatusChip
              label="Awaiting Admin Review"
              color="#f59e0b"
              icon={<FaClock size={12} />}
            />
          </Box>
        </Paper>
      </Box>
    );
  }

  // ----- REJECTED -----
  if (isRejected) {
    return (
      <Box sx={{ p: { xs: 2, md: 4 }, bgcolor: "#f5f5f5", minHeight: "100vh" }}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, md: 5 },
            borderRadius: 3,
            textAlign: "center",
            border: "1px solid #fee2e2",
          }}
        >
          <Box sx={{ fontSize: 56, mb: 2 }}>❌</Box>
          <Typography variant="h5" fontWeight={700} mb={1} color="error.main">
            Application Not Approved
          </Typography>
          {vendorInfo?.rejectionReason && (
            <Alert
              severity="error"
              sx={{ maxWidth: 480, mx: "auto", mb: 2, textAlign: "left" }}
            >
              <AlertTitle>Reason</AlertTitle>
              {vendorInfo.rejectionReason}
            </Alert>
          )}
          <Typography color="text.secondary" mb={3}>
            Please contact support if you believe this is an error.
          </Typography>
          <Button
            variant="outlined"
            color="error"
            sx={{ borderRadius: 2, textTransform: "none" }}
          >
            Contact Support
          </Button>
        </Paper>
      </Box>
    );
  }

  // ----- APPROVED – no active subscription -----
  if (isApproved && subStatus !== "active") {
    const isExpired = subStatus === "expired";
    const isFirstCycle = !sub.startDate;

    return (
      <Box sx={{ p: { xs: 2, md: 4 }, bgcolor: "#f5f5f5", minHeight: "100vh" }}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, md: 5 },
            borderRadius: 3,
            textAlign: "center",
            border: "1px solid #e2e8f0",
          }}
        >
          <Box sx={{ fontSize: 56, mb: 2 }}>{isExpired ? "🔄" : "🎉"}</Box>
          <Typography variant="h5" fontWeight={700} mb={1}>
            {isExpired
              ? "Subscription Expired"
              : "You're Approved! Activate Your Subscription"}
          </Typography>
          <Typography color="text.secondary" mb={3} maxWidth={480} mx="auto">
            {isExpired
              ? "Your subscription has expired. Renew to continue selling."
              : "Your vendor account is approved. Activate your subscription to start selling."}
          </Typography>

          <Box
            sx={{
              display: "flex",
              gap: 2,
              justifyContent: "center",
              flexWrap: "wrap",
              mb: 4,
            }}
          >
            <Box
              sx={{
                border: isFirstCycle ? "2px solid #3b82f6" : "1px solid #e2e8f0",
                borderRadius: 3,
                p: 3,
                minWidth: 200,
                position: "relative",
                bgcolor: isFirstCycle ? "#eff6ff" : "white",
              }}
            >
              {isFirstCycle && (
                <Box
                  sx={{
                    position: "absolute",
                    top: -12,
                    left: "50%",
                    transform: "translateX(-50%)",
                    bgcolor: "#3b82f6",
                    color: "white",
                    px: 1.5,
                    py: 0.3,
                    borderRadius: 99,
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                  }}
                >
                  YOUR PLAN
                </Box>
              )}
              <Typography fontWeight={700} mb={0.5}>
                Introductory
              </Typography>
              <Typography variant="h5" fontWeight={800} color="primary.main">
                ₦25,000
              </Typography>
              <Typography variant="caption" color="text.secondary">
                /month · First 3 months
              </Typography>
            </Box>
            <Box
              sx={{
                border: !isFirstCycle ? "2px solid #3b82f6" : "1px solid #e2e8f0",
                borderRadius: 3,
                p: 3,
                minWidth: 200,
                position: "relative",
                bgcolor: !isFirstCycle ? "#eff6ff" : "white",
              }}
            >
              {!isFirstCycle && (
                <Box
                  sx={{
                    position: "absolute",
                    top: -12,
                    left: "50%",
                    transform: "translateX(-50%)",
                    bgcolor: "#3b82f6",
                    color: "white",
                    px: 1.5,
                    py: 0.3,
                    borderRadius: 99,
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                  }}
                >
                  YOUR PLAN
                </Box>
              )}
              <Typography fontWeight={700} mb={0.5}>
                Standard
              </Typography>
              <Typography variant="h5" fontWeight={800} color="primary.main">
                ₦20,000
              </Typography>
              <Typography variant="caption" color="text.secondary">
                /month · After 3 months
              </Typography>
            </Box>
          </Box>

          <Button
            variant="contained"
            size="large"
            disabled={paymentLoading}
            onClick={handleSubscribe}
            startIcon={<FaCrown />}
            sx={{ borderRadius: 2, textTransform: "none", px: 5 }}
          >
            {paymentLoading
              ? "Redirecting..."
              : `Pay ${formatNaira(isFirstCycle ? 25000 : 20000)} via Paystack`}
          </Button>
        </Paper>
      </Box>
    );
  }

  // ------------------- FULL DASHBOARD (approved + active subscription) -------------------
  return (
    <Box sx={{ p: { xs: 2, sm: 3, md: 4 }, bgcolor: "#f5f5f5", minHeight: "100vh" }}>
      {/* Welcome header */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, sm: 3 },
          mb: 3,
          borderRadius: 3,
          bgcolor: "white",
          border: "1px solid #f1f5f9",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 2,
          flexDirection: isMobile ? "column" : "row",
          textAlign: isMobile ? "center" : "left",
        }}
      >
        <Box>
          <Typography variant="h5" fontWeight="bold">
            Welcome back,{" "}
            {vendorInfo?.name || vendorInfo?.email?.split("@")[0] || "Vendor"}! 👋
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={1}>
            Here&apos;s what&apos;s happening with your store today.
          </Typography>
          <Box
            sx={{
              display: "flex",
              gap: 1,
              flexWrap: "wrap",
              justifyContent: isMobile ? "center" : "flex-start",
            }}
          >
            <StatusChip
              label="Approved"
              color="#10b981"
              icon={<MdVerified size={12} />}
            />
            <StatusChip
              label="Subscription Active"
              color="#3b82f6"
              icon={<FaCrown size={11} />}
            />
          </Box>
        </Box>

        <Link href="/vendor/products">
          <Button
            variant="contained"
            disabled={!canSell}
            sx={{ textTransform: "none", borderRadius: 2 }}
          >
            Manage Products
          </Button>
        </Link>
      </Paper>

      {/* Subscription status banner */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, sm: 3 },
          mb: 3,
          borderRadius: 3,
          bgcolor: "white",
          border: "1px solid #f1f5f9",
        }}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          <Box>
            <Typography
              variant="subtitle1"
              fontWeight={700}
              mb={0.5}
              sx={{ display: "flex", alignItems: "center", gap: 1 }}
            >
              <FaCrown color="#f59e0b" /> Subscription
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Plan:{" "}
              <strong>
                {sub.plan === "intro-3-months"
                  ? "Introductory — ₦25,000/month"
                  : "Standard — ₦20,000/month"}
              </strong>
            </Typography>
            <Typography variant="body2" color="text.secondary" mt={0.3}>
              Expires: <strong>{formatDate(sub.expiresAt)}</strong>
            </Typography>
          </Box>
          <Button
            variant="outlined"
            size="small"
            onClick={handleSubscribe}
            disabled={paymentLoading}
            sx={{ textTransform: "none", borderRadius: 2 }}
          >
            {paymentLoading ? "Loading..." : "Renew Subscription"}
          </Button>
        </Box>
        <SubscriptionBar expiresAt={sub.expiresAt} />
      </Paper>

      {/* ================= BUSINESS ANALYTICS ================= */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, sm: 3 },
          mb: 3,
          borderRadius: 3,
          bgcolor: "white",
          border: "1px solid #f1f5f9",
        }}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            mb: 3,
            gap: 2,
          }}
        >
          <Typography variant="h6" fontWeight="bold">
            Business Analytics
          </Typography>
          <LocalizationProvider dateAdapter={AdapterDateFns}>
            <Box sx={{ display: "flex", gap: 2, alignItems: "center", flexWrap: "wrap" }}>
              <DatePicker
                label="From"
                value={startDate}
                onChange={setStartDate}
                slotProps={{ textField: { size: "small", sx: { width: 140 } } }}
              />
              <DatePicker
                label="To"
                value={endDate}
                onChange={setEndDate}
                slotProps={{ textField: { size: "small", sx: { width: 140 } } }}
              />
              <ToggleButtonGroup
                exclusive
                value={period}
                onChange={(e, val) => val && setPeriod(val)}
                size="small"
              >
                <ToggleButton value="day">Day</ToggleButton>
                <ToggleButton value="week">Week</ToggleButton>
                <ToggleButton value="month">Month</ToggleButton>
                <ToggleButton value="year">Year</ToggleButton>
              </ToggleButtonGroup>
              <Button
                variant="outlined"
                onClick={fetchAnalytics}
                startIcon={<FaSyncAlt />}
                disabled={loadingAnalytics}
              >
                Refresh
              </Button>
            </Box>
          </LocalizationProvider>
        </Box>

        {loadingAnalytics ? (
          <Box sx={{ py: 8, textAlign: "center" }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {/* KPI Cards */}
            <Grid container spacing={2} sx={{ mb: 4 }}>
              <Grid item xs={6} sm={4} md={2.4}>
                <Card variant="outlined" sx={{ height: "100%" }}>
                  <CardContent>
                    <Typography variant="caption" color="text.secondary">
                      Reviews
                    </Typography>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 0.5 }}>
                      <Typography variant="h5">
                        {analytics?.reviewStats?.totalReviews || 0}
                      </Typography>
                      <Box sx={{ display: "flex", alignItems: "center", color: "#fbbf24" }}>
                        {[...Array(5)].map((_, i) => {
                          const rating = analytics?.reviewStats?.avgRating || 0;
                          if (i < Math.floor(rating))
                            return <FaStar key={i} size={14} />;
                          if (i < Math.ceil(rating) && rating % 1 !== 0)
                            return <FaStarHalfAlt key={i} size={14} />;
                          return (
                            <FaStar key={i} size={14} style={{ opacity: 0.3 }} />
                          );
                        })}
                        <Typography variant="caption" sx={{ ml: 0.5 }}>
                          ({analytics?.reviewStats?.avgRating?.toFixed(1) || 0})
                        </Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={6} sm={4} md={2.4}>
                <Card variant="outlined" sx={{ height: "100%" }}>
                  <CardContent>
                    <Typography variant="caption" color="text.secondary">
                      Total Orders
                    </Typography>
                    <Typography variant="h5">
                      {analytics?.salesSummary?.totalOrders || 0}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={6} sm={4} md={2.4}>
                <Card variant="outlined" sx={{ height: "100%" }}>
                  <CardContent>
                    <Typography variant="caption" color="text.secondary">
                      Total Revenue
                    </Typography>
                    <Typography variant="h5">
                      {formatNaira(analytics?.salesSummary?.totalRevenue || 0)}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={6} sm={4} md={2.4}>
                <Card variant="outlined" sx={{ height: "100%" }}>
                  <CardContent>
                    <Typography variant="caption" color="text.secondary">
                      Quantity Sold
                    </Typography>
                    <Typography variant="h5">
                      {analytics?.salesSummary?.totalQuantitySold || 0}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={6} sm={4} md={2.4}>
                <Card variant="outlined" sx={{ height: "100%" }}>
                  <CardContent>
                    <Typography variant="caption" color="text.secondary">
                      Avg Order Value
                    </Typography>
                    <Typography variant="h5">
                      {formatNaira(analytics?.salesSummary?.averageOrderValue || 0)}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            {/* Trends Charts */}
            <Grid container spacing={3}>
              <Grid item xs={12} md={4}>
                <Typography variant="subtitle1" fontWeight="bold" mb={1}>
                  Revenue Trend
                </Typography>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={analytics?.trends || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis tickFormatter={(v) => `₦${(v / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(value) => formatNaira(value)} />
                    <Line
                      type="monotone"
                      dataKey="revenue"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </Grid>
              <Grid item xs={12} md={4}>
                <Typography variant="subtitle1" fontWeight="bold" mb={1}>
                  Orders Trend
                </Typography>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={analytics?.trends || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="orders"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </Grid>
              <Grid item xs={12} md={4}>
                <Typography variant="subtitle1" fontWeight="bold" mb={1}>
                  Quantity Sold Trend
                </Typography>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={analytics?.trends || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="quantity"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </Grid>
            </Grid>
          </>
        )}
      </Paper>

      {/* ================= NOTIFICATIONS SUMMARY ================= */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, sm: 3 },
          mb: 3,
          borderRadius: 3,
          bgcolor: "white",
          border: "1px solid #f1f5f9",
        }}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 2,
          }}
        >
          <Typography variant="h6" fontWeight="bold">
            Notifications Summary
          </Typography>
          <Badge
            badgeContent={analytics?.notifications?.unreadCount || 0}
            color="error"
          >
            <MdNotifications size={24} />
          </Badge>
        </Box>
        <Divider sx={{ mb: 2 }} />
        {!analytics || analytics?.notifications?.recent?.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: "center" }}>
            No recent notifications
          </Typography>
        ) : (
          <List dense disablePadding>
            {analytics.notifications.recent.map((notif) => (
              <ListItem
                key={notif._id}
                sx={{
                  bgcolor: notif.isRead ? "transparent" : "action.hover",
                  borderRadius: 1,
                  mb: 1,
                  px: 1,
                }}
              >
                <ListItemText
                  primary={notif.message}
                  secondary={new Date(notif.createdAt).toLocaleString()}
                  primaryTypographyProps={{ variant: "body2" }}
                  secondaryTypographyProps={{ variant: "caption" }}
                />
                {!notif.isRead && <Chip label="New" size="small" color="primary" />}
              </ListItem>
            ))}
          </List>
        )}
        <Button
          size="small"
          component={Link}
          href="/vendor/inbox"
          sx={{ mt: 1, textTransform: "none" }}
        >
          View all →
        </Button>
      </Paper>

      {/* ================= ACCOUNT SUMMARY (unchanged) ================= */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, sm: 3 },
          mb: 3,
          borderRadius: 3,
          bgcolor: "white",
          border: "1px solid #f1f5f9",
        }}
      >
        <Typography variant="h6" fontWeight="bold" gutterBottom>
          Account Summary
        </Typography>
        <Divider sx={{ mb: 2 }} />
        <Grid container spacing={2}>
          {[
            { label: "Full Name", value: vendorInfo?.name, icon: "👤" },
            { label: "Email", value: vendorInfo?.email, icon: "📧" },
            { label: "Phone", value: vendorInfo?.phoneNumber, icon: "📞" },
            { label: "Matric Number", value: vendorInfo?.matricNumber, icon: "🎓" },
            { label: "Department", value: vendorInfo?.department, icon: "🏛️" },
            {
              label: "Member Since",
              value: formatDate(vendorInfo?.createdAt),
              icon: "📅",
            },
          ].map(({ label, value, icon }) => (
            <Grid item xs={12} sm={6} md={4} key={label}>
              <Box
                sx={{
                  p: 2,
                  bgcolor: "#f8fafc",
                  borderRadius: 2,
                  border: "1px solid #f1f5f9",
                  height: "100%",
                }}
              >
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ textTransform: "uppercase", letterSpacing: 0.5 }}
                >
                  {icon} {label}
                </Typography>
                <Typography variant="body2" fontWeight={600} mt={0.5} noWrap>
                  {value || "—"}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Paper>

      {/* Student ID card */}
      {vendorInfo?.studentIdCard?.url && (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, sm: 3 },
            mb: 3,
            borderRadius: 3,
            bgcolor: "white",
            border: "1px solid #f1f5f9",
          }}
        >
          <Typography
            variant="h6"
            fontWeight="bold"
            gutterBottom
            sx={{ display: "flex", alignItems: "center", gap: 1 }}
          >
            <FaIdCard color="#3b82f6" /> Student ID Card
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <a href={vendorInfo.studentIdCard.url} target="_blank" rel="noopener noreferrer">
            <Box
              component="img"
              src={vendorInfo.studentIdCard.url}
              alt="Student ID Card"
              sx={{
                width: "100%",
                maxWidth: 340,
                height: 180,
                objectFit: "cover",
                borderRadius: 2,
                border: "1px solid #e2e8f0",
                boxShadow: 1,
                transition: "box-shadow 0.2s",
                "&:hover": { boxShadow: 4 },
              }}
            />
            <Typography variant="caption" color="primary.main" display="block" mt={0.5}>
              Click to view full image ↗
            </Typography>
          </a>
        </Paper>
      )}

      {/* Bank info */}
      {vendorInfo?.vendorBankInfo?.bankName && (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, sm: 3 },
            borderRadius: 3,
            bgcolor: "white",
            border: "1px solid #f1f5f9",
          }}
        >
          <Typography
            variant="h6"
            fontWeight="bold"
            gutterBottom
            sx={{ display: "flex", alignItems: "center", gap: 1 }}
          >
            <MdPayment color="#3b82f6" /> Bank Information
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <Grid container spacing={2}>
            {[
              {
                label: "Account Holder",
                value: vendorInfo.vendorBankInfo.accountHolderName,
              },
              { label: "Bank Name", value: vendorInfo.vendorBankInfo.bankName },
              {
                label: "Account Number",
                value: vendorInfo.vendorBankInfo.bankAccountNumber
                  ? `•••• ${vendorInfo.vendorBankInfo.bankAccountNumber.slice(-4)}`
                  : "—",
              },
            ].map(({ label, value }) => (
              <Grid item xs={12} sm={4} key={label}>
                <Box
                  sx={{
                    p: 2,
                    bgcolor: "#f8fafc",
                    borderRadius: 2,
                    border: "1px solid #f1f5f9",
                  }}
                >
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ textTransform: "uppercase", letterSpacing: 0.5 }}
                  >
                    {label}
                  </Typography>
                  <Typography variant="body2" fontWeight={600} mt={0.5}>
                    {value || "—"}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
          <Link href="/vendor/settings">
            <Button variant="text" size="small" sx={{ mt: 1.5, textTransform: "none" }}>
              Update Bank Info →
            </Button>
          </Link>
        </Paper>
      )}
    </Box>
  );
};

export default DashboardHero;