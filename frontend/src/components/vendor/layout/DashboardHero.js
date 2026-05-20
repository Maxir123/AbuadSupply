import React, { useEffect, useState } from "react";
import {
  Box, Paper, Typography, Grid, Card, CardContent,
  Button, Divider, useMediaQuery, useTheme, Alert, AlertTitle, LinearProgress, Chip,
} from "@mui/material";
import {
  FaClock, FaCheckCircle, FaBox, FaTruck, FaBoxOpen,
  FaTimesCircle, FaUndo, FaBan, FaCrown, FaIdCard,
  FaExclamationTriangle, FaLock,
} from "react-icons/fa";
import { MdPayment, MdVerified } from "react-icons/md";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import Link from "next/link";
import Image from "next/image";
import { useSelector } from "react-redux";
import axios from "axios";

// ─────────────────────────────────────────────
//  HELPERS
// ─────────────────────────────────────────────
const formatNaira = (amount) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount || 0);

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString("en-NG", {
        day: "numeric", month: "long", year: "numeric",
      })
    : "N/A";

const daysRemaining = (expiresAt) => {
  if (!expiresAt) return null;
  const diff = new Date(expiresAt) - new Date();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
};

// ─────────────────────────────────────────────
//  STATIC CHART DATA (replace with API when ready)
// ─────────────────────────────────────────────
const chartData = [
  { day: "Mon", sales: 12500, profit: 3750 },
  { day: "Tue", sales: 18200, profit: 5460 },
  { day: "Wed", sales: 9800,  profit: 2940 },
  { day: "Thu", sales: 21300, profit: 6390 },
  { day: "Fri", sales: 27500, profit: 8250 },
  { day: "Sat", sales: 32200, profit: 9660 },
  { day: "Sun", sales: 29800, profit: 8940 },
];

const ORDER_STATS_CONFIG = [
  { label: "Pending",           key: "pending",          icon: FaClock,       color: "#f59e0b" },
  { label: "Confirmed",         key: "confirmed",        icon: FaCheckCircle, color: "#10b981" },
  { label: "Packaging",         key: "packaging",        icon: FaBox,         color: "#3b82f6" },
  { label: "Out For Delivery",  key: "outForDelivery",   icon: FaTruck,       color: "#6366f1" },
  { label: "Delivered",         key: "delivered",        icon: FaBoxOpen,     color: "#10b981" },
  { label: "Cancelled",         key: "cancelled",        icon: FaTimesCircle, color: "#ef4444" },
  { label: "Returned",          key: "returned",         icon: FaUndo,        color: "#f59e0b" },
  { label: "Failed To Deliver", key: "failedToDeliver",  icon: FaBan,         color: "#ef4444" },
];

// ─────────────────────────────────────────────
//  SUB-COMPONENTS
// ─────────────────────────────────────────────

/** Reusable status chip */
const StatusChip = ({ label, color, icon }) => (
  <Box
    sx={{
      display: "inline-flex", alignItems: "center", gap: 0.7,
      px: 1.5, py: 0.5, borderRadius: 99,
      fontSize: "0.72rem", fontWeight: 700,
      bgcolor: `${color}18`, color, border: `1px solid ${color}30`,
    }}
  >
    {icon}
    {label}
  </Box>
);

/** Subscription progress bar */
const SubscriptionBar = ({ expiresAt }) => {
  const days = daysRemaining(expiresAt);
  if (days === null) return null;
  const pct = Math.min(100, (days / 30) * 100);
  const barColor = days <= 7 ? "#ef4444" : days <= 14 ? "#f59e0b" : "#10b981";

  return (
    <Box sx={{ mt: 1 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
        <Typography variant="caption" color="text.secondary">Subscription time remaining</Typography>
        <Typography variant="caption" fontWeight={700} color={barColor}>
          {days} day{days !== 1 ? "s" : ""} left
        </Typography>
      </Box>
      <LinearProgress
        variant="determinate"
        value={pct}
        sx={{
          height: 7, borderRadius: 4,
          bgcolor: "#f1f5f9",
          "& .MuiLinearProgress-bar": { bgcolor: barColor, borderRadius: 4 },
        }}
      />
      {days <= 7 && (
        <Typography variant="caption" color="error" sx={{ mt: 0.5, display: "block" }}>
          ⚠️ Renew soon to keep selling.
        </Typography>
      )}
    </Box>
  );
};

// ─────────────────────────────────────────────
//  MAIN COMPONENT
// ─────────────────────────────────────────────
const DashboardHero = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const { vendorInfo } = useSelector((state) => state.vendors);

  const [paymentLoading, setPaymentLoading] = useState(false);

  // Derived status values — handle both `status` and `isApproved` field names
  const approvalStatus = vendorInfo?.status || vendorInfo?.isApproved || "pending";
  const sub            = vendorInfo?.subscription || {};
  const subStatus      = sub.status || "inactive";
  const isApproved     = approvalStatus === "approved";
  const isRejected     = approvalStatus === "rejected";
  const isPending      = approvalStatus === "pending";
  const canSell        = isApproved && subStatus === "active" && !vendorInfo?.isBlocked;

  // ── Initiate subscription payment ────────
  const handleSubscribe = async () => {
    if (!vendorInfo?._id) return;
    setPaymentLoading(true);
    try {
      const { data } = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/api/vendors/${vendorInfo._id}/subscribe`,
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

  // ── Mock order counts (replace with real API) ─
  const orderCounts = {
    pending: 3, confirmed: 4, packaging: 1,
    outForDelivery: 2, delivered: 10,
    cancelled: 1, returned: 1, failedToDeliver: 2,
  };

  // ── Chart tooltip ─────────────────────────
  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <Box sx={{ bgcolor: "white", p: 1.5, border: "1px solid #e2e8f0", borderRadius: 2, boxShadow: 3 }}>
        <Typography variant="body2" fontWeight="bold" mb={0.5}>{label}</Typography>
        <Typography variant="body2" color="primary.main">Sales: {formatNaira(payload[0]?.value)}</Typography>
        <Typography variant="body2" color="success.main">Profit: {formatNaira(payload[1]?.value)}</Typography>
      </Box>
    );
  };

  // ─────────────────────────────────────────
  //  BLOCKED
  // ─────────────────────────────────────────
  if (vendorInfo?.isBlocked) {
    return (
      <Box sx={{ p: { xs: 2, md: 4 }, bgcolor: "#f5f5f5", minHeight: "100vh" }}>
        <Alert severity="error" sx={{ borderRadius: 3 }}>
          <AlertTitle sx={{ fontWeight: 700 }}>Account Suspended</AlertTitle>
          Your vendor account has been suspended. Please contact support for assistance.
        </Alert>
      </Box>
    );
  }

  // ─────────────────────────────────────────
  //  PENDING — registration fee not paid yet
  // ─────────────────────────────────────────
  if (isPending && !vendorInfo?.registrationFeePaid) {
    return (
      <Box sx={{ p: { xs: 2, md: 4 }, bgcolor: "#f5f5f5", minHeight: "100vh" }}>
        <Paper elevation={0} sx={{ p: { xs: 3, md: 5 }, borderRadius: 3, textAlign: "center", border: "1px solid #e2e8f0" }}>
          <Box sx={{ fontSize: 56, mb: 2 }}>💳</Box>
          <Typography variant="h5" fontWeight={700} mb={1}>
            Complete Your Registration
          </Typography>
          <Typography color="text.secondary" mb={3} maxWidth={460} mx="auto">
            Your application has been submitted. Pay the one-time registration fee of{" "}
            <strong>₦25,000</strong> to proceed to admin review.
          </Typography>

          {/* Fee breakdown */}
          <Box sx={{ bgcolor: "#f8fafc", borderRadius: 2, border: "1px solid #e2e8f0", p: 3, mb: 3, maxWidth: 380, mx: "auto", textAlign: "left" }}>
            <Typography variant="body2" fontWeight={700} mb={1.5} color="text.primary">
              💡 What happens after payment
            </Typography>
            {[
              "Admin reviews your student ID and payment",
              "You'll be notified by email once approved",
              "Activate your subscription to start selling",
            ].map((step, i) => (
              <Box key={i} sx={{ display: "flex", gap: 1, mb: 1 }}>
                <Typography variant="body2" color="primary.main" fontWeight={700}>{i + 1}.</Typography>
                <Typography variant="body2" color="text.secondary">{step}</Typography>
              </Box>
            ))}
          </Box>

          <Link href={`/vendor/pay-registration?vendorId=${vendorInfo?._id}`}>
            <Button variant="contained" size="large" sx={{ borderRadius: 2, textTransform: "none", px: 4, fontWeight: 700 }}>
              Pay {formatNaira(25000)} via Paystack
            </Button>
          </Link>
        </Paper>
      </Box>
    );
  }

  // ─────────────────────────────────────────
  //  PENDING — fee paid, awaiting admin review
  // ─────────────────────────────────────────
  if (isPending && vendorInfo?.registrationFeePaid) {
    return (
      <Box sx={{ p: { xs: 2, md: 4 }, bgcolor: "#f5f5f5", minHeight: "100vh" }}>
        <Paper elevation={0} sx={{ p: { xs: 3, md: 5 }, borderRadius: 3, textAlign: "center", border: "1px solid #e2e8f0" }}>
          <Box sx={{ fontSize: 56, mb: 2 }}>🕐</Box>
          <Typography variant="h5" fontWeight={700} mb={1}>
            Application Under Review
          </Typography>
          <Typography color="text.secondary" mb={3} maxWidth={460} mx="auto">
            Your registration fee has been confirmed. Our admin team is reviewing your
            student ID card. You&apos;ll receive an email once a decision is made.
          </Typography>
          <Box sx={{ display: "flex", justifyContent: "center", gap: 2, flexWrap: "wrap" }}>
            <StatusChip label="Fee Paid ✓" color="#10b981" icon={<MdVerified size={12} />} />
            <StatusChip label="Awaiting Admin Review" color="#f59e0b" icon={<FaClock size={12} />} />
          </Box>
        </Paper>
      </Box>
    );
  }

  // ─────────────────────────────────────────
  //  REJECTED
  // ─────────────────────────────────────────
  if (isRejected) {
    return (
      <Box sx={{ p: { xs: 2, md: 4 }, bgcolor: "#f5f5f5", minHeight: "100vh" }}>
        <Paper elevation={0} sx={{ p: { xs: 3, md: 5 }, borderRadius: 3, textAlign: "center", border: "1px solid #fee2e2" }}>
          <Box sx={{ fontSize: 56, mb: 2 }}>❌</Box>
          <Typography variant="h5" fontWeight={700} mb={1} color="error.main">
            Application Not Approved
          </Typography>
          {vendorInfo?.rejectionReason && (
            <Alert severity="error" sx={{ maxWidth: 480, mx: "auto", mb: 2, textAlign: "left" }}>
              <AlertTitle>Reason</AlertTitle>
              {vendorInfo.rejectionReason}
            </Alert>
          )}
          <Typography color="text.secondary" mb={3}>
            Please contact support if you believe this is an error.
          </Typography>
          <Button variant="outlined" color="error" sx={{ borderRadius: 2, textTransform: "none" }}>
            Contact Support
          </Button>
        </Paper>
      </Box>
    );
  }

  // ─────────────────────────────────────────
  //  APPROVED — no active subscription
  // ─────────────────────────────────────────
  if (isApproved && subStatus !== "active") {
    const isExpired = subStatus === "expired";
    const isFirstCycle = !sub.startDate;

    return (
      <Box sx={{ p: { xs: 2, md: 4 }, bgcolor: "#f5f5f5", minHeight: "100vh" }}>
        <Paper elevation={0} sx={{ p: { xs: 3, md: 5 }, borderRadius: 3, textAlign: "center", border: "1px solid #e2e8f0" }}>
          <Box sx={{ fontSize: 56, mb: 2 }}>{isExpired ? "🔄" : "🎉"}</Box>
          <Typography variant="h5" fontWeight={700} mb={1}>
            {isExpired ? "Subscription Expired" : "You're Approved! Activate Your Subscription"}
          </Typography>
          <Typography color="text.secondary" mb={3} maxWidth={480} mx="auto">
            {isExpired
              ? "Your subscription has expired. Renew now to continue selling on the marketplace."
              : "Your vendor account is approved. Activate your subscription to start listing products and selling."}
          </Typography>

          {/* Pricing table */}
          <Box
            sx={{
              display: "flex", gap: 2, justifyContent: "center",
              flexWrap: "wrap", mb: 4,
            }}
          >
            {/* Intro plan */}
            <Box
              sx={{
                border: isFirstCycle ? "2px solid #3b82f6" : "1px solid #e2e8f0",
                borderRadius: 3, p: 3, minWidth: 200, position: "relative",
                bgcolor: isFirstCycle ? "#eff6ff" : "white",
              }}
            >
              {isFirstCycle && (
                <Box sx={{
                  position: "absolute", top: -12, left: "50%", transform: "translateX(-50%)",
                  bgcolor: "#3b82f6", color: "white", px: 1.5, py: 0.3,
                  borderRadius: 99, fontSize: "0.7rem", fontWeight: 700, whiteSpace: "nowrap",
                }}>
                  YOUR PLAN
                </Box>
              )}
              <Typography fontWeight={700} mb={0.5}>Introductory</Typography>
              <Typography variant="h5" fontWeight={800} color="primary.main">₦25,000</Typography>
              <Typography variant="caption" color="text.secondary">/month · First 3 months</Typography>
            </Box>

            {/* Standard plan */}
            <Box
              sx={{
                border: !isFirstCycle ? "2px solid #3b82f6" : "1px solid #e2e8f0",
                borderRadius: 3, p: 3, minWidth: 200, position: "relative",
                bgcolor: !isFirstCycle ? "#eff6ff" : "white",
              }}
            >
              {!isFirstCycle && (
                <Box sx={{
                  position: "absolute", top: -12, left: "50%", transform: "translateX(-50%)",
                  bgcolor: "#3b82f6", color: "white", px: 1.5, py: 0.3,
                  borderRadius: 99, fontSize: "0.7rem", fontWeight: 700, whiteSpace: "nowrap",
                }}>
                  YOUR PLAN
                </Box>
              )}
              <Typography fontWeight={700} mb={0.5}>Standard</Typography>
              <Typography variant="h5" fontWeight={800} color="primary.main">₦20,000</Typography>
              <Typography variant="caption" color="text.secondary">/month · After 3 months</Typography>
            </Box>
          </Box>

          <Button
            variant="contained"
            size="large"
            disabled={paymentLoading}
            onClick={handleSubscribe}
            startIcon={<FaCrown />}
            sx={{ borderRadius: 2, textTransform: "none", px: 5, fontWeight: 700 }}
          >
            {paymentLoading
              ? "Redirecting to Paystack..."
              : `Pay ${formatNaira(isFirstCycle ? 25000 : 20000)} via Paystack`}
          </Button>
          <Typography variant="caption" color="text.secondary" display="block" mt={1}>
            Secured by Paystack
          </Typography>
        </Paper>
      </Box>
    );
  }

  // ─────────────────────────────────────────
  //  FULL DASHBOARD — approved + active sub
  // ─────────────────────────────────────────
  return (
    <Box sx={{ p: { xs: 2, sm: 3, md: 4 }, bgcolor: "#f5f5f5", minHeight: "100vh" }}>

      {/* ── Welcome header ── */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, sm: 3 }, mb: 3, borderRadius: 3,
          display: "flex", justifyContent: "space-between",
          alignItems: "center", flexWrap: "wrap", gap: 2,
          bgcolor: "white", border: "1px solid #f1f5f9",
          flexDirection: isMobile ? "column" : "row",
          textAlign: isMobile ? "center" : "left",
        }}
      >
        <Box>
          <Typography variant="h5" fontWeight="bold">
            Welcome back, {vendorInfo?.name || vendorInfo?.email?.split("@")[0] || "Vendor"}! 👋
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={1}>
            Here&apos;s what&apos;s happening with your store today.
          </Typography>
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", justifyContent: isMobile ? "center" : "flex-start" }}>
            <StatusChip label="Approved" color="#10b981" icon={<MdVerified size={12} />} />
            <StatusChip label="Subscription Active" color="#3b82f6" icon={<FaCrown size={11} />} />
          </Box>
        </Box>
        <Link href="/vendor/products">
          <Button variant="contained" sx={{ textTransform: "none", borderRadius: 2 }}>
            Manage Products
          </Button>
        </Link>
      </Paper>

      {/* ── Subscription status banner ── */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, sm: 3 }, mb: 3, borderRadius: 3,
          bgcolor: "white", border: "1px solid #f1f5f9",
        }}
      >
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 2 }}>
          <Box>
            <Typography variant="subtitle1" fontWeight={700} mb={0.5} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <FaCrown color="#f59e0b" />
              Subscription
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
            sx={{ textTransform: "none", borderRadius: 2, flexShrink: 0 }}
          >
            {paymentLoading ? "Loading..." : "Renew Subscription"}
          </Button>
        </Box>
        <SubscriptionBar expiresAt={sub.expiresAt} />
      </Paper>

      {/* ── Order analytics ── */}
      <Paper
        elevation={0}
        sx={{ p: { xs: 2, sm: 3 }, mb: 3, borderRadius: 3, bgcolor: "white", border: "1px solid #f1f5f9" }}
      >
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
          <Typography variant="h6" fontWeight="bold">Order Analytics</Typography>
          <Button variant="text" size="small" sx={{ textTransform: "none" }}>Last 30 days</Button>
        </Box>
        <Divider sx={{ mb: 3 }} />

        <Grid container spacing={2}>
          {ORDER_STATS_CONFIG.map((stat) => (
            <Grid item xs={6} sm={4} md={3} key={stat.key}>
              <Card
                variant="outlined"
                sx={{ borderRadius: 2, transition: "all 0.2s", "&:hover": { boxShadow: 3 }, height: "100%" }}
              >
                <CardContent>
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
                    <stat.icon size={20} color={stat.color} />
                    <Typography variant="h5" fontWeight="bold">
                      {orderCounts[stat.key] ?? 0}
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary" fontSize="0.78rem">
                    {stat.label}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Paper>

      {/* ── Sales chart ── */}
      <Paper
        elevation={0}
        sx={{ p: { xs: 2, sm: 3 }, mb: 3, borderRadius: 3, bgcolor: "white", border: "1px solid #f1f5f9", overflow: "hidden" }}
      >
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
          <Typography variant="h6" fontWeight="bold">Sales & Profit Overview</Typography>
          <Button variant="text" size="small" sx={{ textTransform: "none" }}>Last 7 days</Button>
        </Box>
        <Divider sx={{ mb: 3 }} />

        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="day" tick={{ fontSize: 12 }} />
            <YAxis
              tickFormatter={(v) => `₦${(v / 1000).toFixed(0)}k`}
              tick={{ fontSize: 12 }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend verticalAlign="top" height={36} />
            <Line
              type="monotone" dataKey="sales" stroke="#3b82f6"
              strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} name="Sales"
            />
            <Line
              type="monotone" dataKey="profit" stroke="#10b981"
              strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} name="Profit"
            />
          </LineChart>
        </ResponsiveContainer>
      </Paper>

      {/* ── Vendor info summary ── */}
      <Paper
        elevation={0}
        sx={{ p: { xs: 2, sm: 3 }, mb: 3, borderRadius: 3, bgcolor: "white", border: "1px solid #f1f5f9" }}
      >
        <Typography variant="h6" fontWeight="bold" gutterBottom>Account Summary</Typography>
        <Divider sx={{ mb: 2 }} />

        <Grid container spacing={2}>
          {[
            { label: "Full Name",       value: vendorInfo?.name,          icon: "👤" },
            { label: "Email",           value: vendorInfo?.email,         icon: "📧" },
            { label: "Phone",           value: vendorInfo?.phoneNumber,   icon: "📞" },
            { label: "Matric Number",   value: vendorInfo?.matricNumber,  icon: "🎓" },
            { label: "Department",      value: vendorInfo?.department,    icon: "🏛️" },
            { label: "Member Since",    value: formatDate(vendorInfo?.createdAt), icon: "📅" },
          ].map(({ label, value, icon }) => (
            <Grid item xs={12} sm={6} md={4} key={label}>
              <Box sx={{ p: 2, bgcolor: "#f8fafc", borderRadius: 2, border: "1px solid #f1f5f9", height: "100%" }}>
                <Typography variant="caption" color="text.secondary" sx={{ textTransform: "uppercase", letterSpacing: 0.5 }}>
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

      {/* ── Student ID card ── */}
      {vendorInfo?.studentIdCard?.url && (
        <Paper
          elevation={0}
          sx={{ p: { xs: 2, sm: 3 }, mb: 3, borderRadius: 3, bgcolor: "white", border: "1px solid #f1f5f9" }}
        >
          <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <FaIdCard color="#3b82f6" /> Student ID Card
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <a href={vendorInfo.studentIdCard.url} target="_blank" rel="noopener noreferrer">
            <Box
              component="img"
              src={vendorInfo.studentIdCard.url}
              alt="Student ID Card"
              sx={{
                width: "100%", maxWidth: 340, height: 180,
                objectFit: "cover", borderRadius: 2,
                border: "1px solid #e2e8f0",
                boxShadow: 1, transition: "box-shadow 0.2s",
                "&:hover": { boxShadow: 4 },
              }}
            />
            <Typography variant="caption" color="primary.main" display="block" mt={0.5}>
              Click to view full image ↗
            </Typography>
          </a>
        </Paper>
      )}

      {/* ── Bank info ── */}
      {vendorInfo?.vendorBankInfo?.bankName && (
        <Paper
          elevation={0}
          sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, bgcolor: "white", border: "1px solid #f1f5f9" }}
        >
          <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <MdPayment color="#3b82f6" /> Bank Information
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <Grid container spacing={2}>
            {[
              { label: "Account Holder", value: vendorInfo.vendorBankInfo.accountHolderName },
              { label: "Bank Name",      value: vendorInfo.vendorBankInfo.bankName },
              {
                label: "Account Number",
                value: vendorInfo.vendorBankInfo.bankAccountNumber
                  ? `•••• ${vendorInfo.vendorBankInfo.bankAccountNumber.slice(-4)}`
                  : "—",
              },
            ].map(({ label, value }) => (
              <Grid item xs={12} sm={4} key={label}>
                <Box sx={{ p: 2, bgcolor: "#f8fafc", borderRadius: 2, border: "1px solid #f1f5f9" }}>
                  <Typography variant="caption" color="text.secondary" sx={{ textTransform: "uppercase", letterSpacing: 0.5 }}>
                    {label}
                  </Typography>
                  <Typography variant="body2" fontWeight={600} mt={0.5}>{value || "—"}</Typography>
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