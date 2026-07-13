import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/router";
import { ArrowLeft, Lock, CheckCircle, CreditCard, Loader2 } from "lucide-react";
import Link from "next/link";
import axiosInstance from "@/utils/axiosInstance";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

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
      await axiosInstance.get(
        `/api/vendors/verify-payment?reference=${reference}`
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
      const { data } = await axiosInstance.post(
        `/api/vendors/${vendorId}/pay-registration`,
        {}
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
      <div className="bg-slate-50 min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-sm border-slate-200 text-center">
          <CardContent className="p-8">
            <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-primary" />
            <h2 className="text-xl font-bold mb-2 text-slate-900">Confirming Payment...</h2>
            <p className="text-sm text-slate-500">
              Please don&apos;t close this window. We are securing your transaction details and updating your application.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Render Success Screen
  if (paymentSuccess) {
    return (
      <div className="bg-slate-50 min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-lg shadow-sm border-slate-200 text-center bg-white">
          <CardContent className="p-6 md:p-10">
            <div className="flex justify-center text-green-500 mb-4">
              <CheckCircle className="w-16 h-16" />
            </div>
            <h2 className="text-2xl font-extrabold mb-2 text-slate-900">Payment Successful!</h2>
            <p className="text-base text-slate-600 mb-6">
              Your vendor registration fee has been received and your application is now <strong className="font-bold">Pending Verification</strong>.
            </p>
            <p className="text-sm text-slate-500 mb-8">
              Our admin team will review your submitted documents. You will receive an email once your storefront is approved!
            </p>
            <Link href="/" passHref legacyBehavior>
              <Button size="lg" className="w-full rounded-lg py-6 font-bold text-base">
                Return to Homepage
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-xl">
        <div className="mb-4">
          <Link href="/vendor/dashboard" passHref legacyBehavior>
            <Button variant="ghost" className="text-slate-600 font-semibold hover:bg-slate-200 -ml-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        <Card className="shadow-sm border-slate-200 bg-white text-center">
          <CardContent className="p-6 md:p-10">
            <div className="text-6xl mb-4">💳</div>
            <h2 className="text-2xl font-extrabold mb-2 text-slate-900">Registration Fee Checkout</h2>
            <p className="text-sm text-slate-500 mb-8">
              Secure one-time processing fee to complete your vendor application.
            </p>

            {errorMessage && (
              <Alert variant="destructive" className="mb-6 text-left rounded-lg">
                <AlertTitle className="font-bold">Transaction Alert</AlertTitle>
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}

            <div className="bg-slate-50 rounded-xl border border-slate-200 p-6 mb-8 text-left">
              <div className="flex justify-between items-center mb-4">
                <span className="text-base font-bold text-slate-900">Vendor Access Fee</span>
                <span className="text-xl font-extrabold text-primary">{formatNaira(25000)}</span>
              </div>
              <hr className="my-4 border-slate-200" />
              <div className="flex items-start gap-2 text-slate-500">
                <Lock className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span className="text-xs">
                  Transactions are safely processed via Paystack. Your banking credentials are never saved.
                </span>
              </div>
            </div>

            <Button
              size="lg"
              className="w-full rounded-lg py-6 font-bold text-base"
              disabled={loading || !vendorId}
              onClick={handlePayment}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Connecting to Paystack...
                </>
              ) : (
                <>
                  <CreditCard className="mr-2 h-5 w-5" />
                  Pay {formatNaira(25000)} Now
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PayRegistration;