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
  const { vendorId, reference } = router.query;

  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [paymentSuccess, setPaymentSuccess] = useState(false);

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
  }, [reference]);

  useEffect(() => {
    if (reference) {
      handleVerifyPayment();
    }
  }, [reference, handleVerifyPayment]);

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

  // ── Verifying Screen ──
  if (verifying) {
    return (
      <div className="bg-slate-50 min-h-screen flex items-center justify-center p-3 sm:p-4">
        <Card className="w-full max-w-md shadow-sm border-slate-200 text-center">
          <CardContent className="p-5 sm:p-8">
            <Loader2 className="w-10 h-10 sm:w-12 sm:h-12 animate-spin mx-auto mb-3 sm:mb-4 text-primary" />
            <h2 className="text-lg sm:text-xl font-bold mb-1 sm:mb-2 text-slate-900">Confirming Payment...</h2>
            <p className="text-sm md:text-xs sm:text-sm text-slate-500">
              Please don&apos;t close this window. We are securing your transaction details and updating your application.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ── Success Screen ──
  if (paymentSuccess) {
    return (
      <div className="bg-slate-50 min-h-screen flex items-center justify-center p-3 sm:p-4">
        <Card className="w-full max-w-lg shadow-sm border-slate-200 text-center bg-white">
          <CardContent className="p-5 sm:p-8 md:p-10">
            <div className="flex justify-center text-green-500 mb-3 sm:mb-4">
              <CheckCircle className="w-14 h-14 sm:w-16 sm:h-16" />
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold mb-1 sm:mb-2 text-slate-900">Payment Successful!</h2>
            <p className="text-sm sm:text-base text-slate-600 mb-4 sm:mb-6">
              Your vendor registration fee has been received and your application is now <strong className="font-bold">Pending Verification</strong>.
            </p>
            <p className="text-sm md:text-xs sm:text-sm text-slate-500 mb-6 sm:mb-8">
              Our admin team will review your submitted documents. You will receive an email once your storefront is approved!
            </p>
            <Link href="/" passHref legacyBehavior>
              <Button size="lg" className="w-full rounded-lg py-4 sm:py-6 font-bold text-sm sm:text-base">
                Return to Homepage
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ── Main Payment Screen ──
  return (
    <div className="bg-slate-50 min-h-screen flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-xl">
        <div className="mb-3 sm:mb-4">
          <Link href="/vendor/dashboard" passHref legacyBehavior>
            <Button variant="ghost" className="text-slate-600 font-semibold hover:bg-slate-200 -ml-2 sm:-ml-4 text-sm md:text-xs sm:text-sm">
              <ArrowLeft className="mr-1 sm:mr-2 h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 sm:h-4 sm:w-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        <Card className="shadow-sm border-slate-200 bg-white text-center">
          <CardContent className="p-4 sm:p-6 md:p-10">
            <div className="text-4xl sm:text-6xl mb-3 sm:mb-4">💳</div>
            <h2 className="text-xl sm:text-2xl font-extrabold mb-1 sm:mb-2 text-slate-900">Registration Fee Checkout</h2>
            <p className="text-sm md:text-xs sm:text-sm text-slate-500 mb-5 sm:mb-8">
              Secure one-time processing fee to complete your vendor application.
            </p>

            {errorMessage && (
              <Alert variant="destructive" className="mb-4 sm:mb-6 text-left rounded-lg text-sm md:text-xs sm:text-sm">
                <AlertTitle className="font-bold">Transaction Alert</AlertTitle>
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}

            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 sm:p-6 mb-5 sm:mb-8 text-left">
              <div className="flex justify-between items-center mb-3 sm:mb-4">
                <span className="text-sm sm:text-base font-bold text-slate-900">Vendor Access Fee</span>
                <span className="text-lg sm:text-xl font-extrabold text-primary">{formatNaira(25000)}</span>
              </div>
              <hr className="my-3 sm:my-4 border-slate-200" />
              <div className="flex items-start gap-2 text-slate-500">
                <Lock className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4 mt-0.5 flex-shrink-0" />
                <span className="text-[10px] sm:text-xs">
                  Transactions are safely processed via Paystack. Your banking credentials are never saved.
                </span>
              </div>
            </div>

            <Button
              size="lg"
              className="w-full rounded-lg py-4 sm:py-6 font-bold text-sm sm:text-base"
              disabled={loading || !vendorId}
              onClick={handlePayment}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-1 sm:mr-2 h-5 md:h-4 w-5 md:w-4 sm:h-5 sm:w-5 animate-spin" />
                  Connecting to Paystack...
                </>
              ) : (
                <>
                  <CreditCard className="mr-1 sm:mr-2 h-5 md:h-4 w-5 md:w-4 sm:h-5 sm:w-5" />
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