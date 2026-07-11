import React, { useEffect, useState, useCallback} from "react";
import { useRouter } from "next/router";
import {
  Box,
  Paper,
  Typography,
  Button,
  CircularProgress,
  Alert,
  AlertTitle,
  Container,
  Divider,
} from "@mui/material";
import { FaArrowLeft, FaLock, FaCheckCircle } from "react-icons/fa";
import { MdPayment } from "react-icons/md";
import Link from "next/link";
import axios from "axios";

const formatNaira = (amount) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(amount || 0);

const PayRegistration = () => {
  const router = useRouter();
  // Paystack automatically appends 'reference' when redirecting back
  const { vendorId, reference } = router.query;

  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // 2. Verify Payment Status after Redirect
  const handleVerifyPayment = useCallback(async () => {
    setVerifying(true);
    setErrorMessage("");

    try {
      await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/api/vendors/verify-payment?reference=${reference}`,
        { withCredentials: true }
      );

      setPaymentSuccess(true);
      setVerifying(false);
    } catch (err) {
      console.error("Verification Error:", err);
      setErrorMessage(
        err?.response?.data?.error ||
        "Payment verification failed. Please contact support."
      );
      setVerifying(false);
    }
  }, [reference, router]);

  // Listen for the Paystack reference in the URL on mount/update
  useEffect(() => {
    if (reference) {
      handleVerifyPayment();
    }
  }, [reference, handleVerifyPayment]);

  // 1. Initiate Paystack Transaction
  const handlePayment = async () => {
    if (!vendorId) {
      setErrorMessage("Missing Vendor ID. Please navigate from your dashboard.");
      return;
    }

    setLoading(true);
    setErrorMessage("");

    try {
      const { data } = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/api/vendors/${vendorId}/pay-registration`,
        {},
        { withCredentials: true }
      );

      if (data?.paymentUrl) {
        window.location.href = data.paymentUrl;
      } else {
        throw new Error("Payment URL not returned from the server.");
      }
    } catch (err) {
      console.error("Paystack Initialization Error:", err);
      setErrorMessage(
        err?.response?.data?.error || "Could not initiate payment. Try again."
      );
      setLoading(false);
    }
  };

  // Render a clean verifying screen if returning from Paystack
  if (verifying) {
    return (
      <Box sx={{ bgcolor: "#f5f5f5", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Paper elevation={0} sx={{ p: 5, borderRadius: 3, textAlign: "center", border: "1px solid #e2e8f0", maxWidth: 400 }}>
          <CircularProgress size={48} sx={{ mb: 2 }} />
          <Typography variant="h6" fontWeight={700} mb={1}>
            Confirming Payment...
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Please don&apos;t close this window. We are securing your transaction details and updating your application.
          </Typography>
        </Paper>
      </Box>
    );
  }

  // Render Success Screen
  if (paymentSuccess) {
    return (
      <Box sx={{ bgcolor: "#f5f5f5", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", p: 2 }}>
        <Paper elevation={0} sx={{ p: { xs: 3, md: 5 }, borderRadius: 3, textAlign: "center", border: "1px solid #e2e8f0", bgcolor: "white", maxWidth: 500 }}>
          <Box sx={{ color: "success.main", fontSize: 64, mb: 2, display: "flex", justifyContent: "center" }}>
            <FaCheckCircle />
          </Box>
          <Typography variant="h5" fontWeight={800} mb={1}>
            Payment Successful!
          </Typography>
          <Typography variant="body1" color="text.secondary" mb={4}>
            Your vendor registration fee has been received and your application is now <b>Pending Verification</b>.
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={4}>
            Our admin team will review your submitted documents. You will receive an email once your storefront is approved!
          </Typography>
          <Link href="/" passHref legacyBehavior>
            <Button variant="contained" size="large" fullWidth sx={{ borderRadius: 2.5, py: 1.5, fontWeight: 700, textTransform: "none" }}>
              Return to Homepage
            </Button>
          </Link>
        </Paper>
      </Box>
    );
  }

  return (
    <Box sx={{ bgcolor: "#f5f5f5", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", p: 2 }}>
      <Container maxWidth="sm">
        <Box sx={{ mb: 3 }}>
          <Link href="/vendor/dashboard" passHref legacyBehavior>
            <Button component="a" startIcon={<FaArrowLeft />} sx={{ textTransform: "none", color: "text.secondary", fontWeight: 600 }}>
              Back to Dashboard
            </Button>
          </Link>
        </Box>

        <Paper elevation={0} sx={{ p: { xs: 3, md: 5 }, borderRadius: 3, textAlign: "center", border: "1px solid #e2e8f0", bgcolor: "white" }}>
          <Box sx={{ fontSize: 56, mb: 1 }}>💳</Box>
          <Typography variant="h5" fontWeight={800} mb={1}>
            Registration Fee Checkout
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={4}>
            Secure one-time processing fee to complete your vendor application.
          </Typography>

          {errorMessage && (
            <Alert severity="error" sx={{ mb: 3, textAlign: "left", borderRadius: 2 }}>
              <AlertTitle>Transaction Alert</AlertTitle>
              {errorMessage}
            </Alert>
          )}

          <Box sx={{ bgcolor: "#f8fafc", borderRadius: 3, border: "1px solid #e2e8f0", p: 3, mb: 4, textAlign: "left" }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.5 }}>
              <Typography variant="body1" fontWeight={700}>Vendor Access Fee</Typography>
              <Typography variant="h6" fontWeight={800} color="primary.main">{formatNaira(25000)}</Typography>
            </Box>
            <Divider sx={{ my: 1.5 }} />
            <Box sx={{ display: "flex", gap: 1, alignItems: "center", color: "text.secondary" }}>
              <FaLock size={12} />
              <Typography variant="caption">
                Transactions are safely processed via Paystack. Your banking credentials are never saved.
              </Typography>
            </Box>
          </Box>

          <Button
            variant="contained"
            size="large"
            fullWidth
            disabled={loading || !vendorId}
            onClick={handlePayment}
            startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <MdPayment />}
            sx={{ borderRadius: 2.5, textTransform: "none", py: 1.5, fontWeight: 700, fontSize: "1rem", boxShadow: "none", "&:hover": { boxShadow: "none" } }}
          >
            {loading ? "Connecting to Paystack..." : `Pay ${formatNaira(25000)} Now`}
          </Button>
        </Paper>
      </Container>
    </Box>
  );
};

export default PayRegistration;