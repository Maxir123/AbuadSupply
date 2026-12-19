import { useState } from "react";
import { useRouter } from "next/router";
import { Stepper, Step, StepLabel } from "@mui/material";
import { styled } from "@mui/system";
import { useDispatch } from "react-redux";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import axios from "@/utils/axiosInstance";
import { setPaymentMethod } from "@/redux/slices/checkoutSlice";

const steps = ["User Login", "Shipping Address", "Payment Method", "Place Order"];

// ── Even smaller stepper labels on mobile ──
const CustomStepLabel = styled(StepLabel)(({ theme }) => ({
  "& .MuiStepLabel-label": {
    fontSize: "0.5rem",
    fontWeight: "600",
    color: "#9E9E9E",
  },
  "& .Mui-active .MuiStepLabel-label": { color: "#E44343" },
  "& .Mui-completed .MuiStepLabel-label": { color: "#4CAF50" },
  [theme.breakpoints.up("sm")]: {
    "& .MuiStepLabel-label": {
      fontSize: "0.65rem",
    },
  },
  [theme.breakpoints.up("md")]: {
    "& .MuiStepLabel-label": {
      fontSize: "0.875rem",
    },
  },
}));

const PaymentMethod = ({ categories }) => {
  const router = useRouter();
  const dispatch = useDispatch();
  const [selectedPayment, setSelectedPayment] = useState("paystack");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(setPaymentMethod(selectedPayment));
    setIsSubmitting(true);
    router.push("/checkout/place-order");
  };

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      <Header categories={categories} />

      {/* ── Stepper – extra compact on mobile ── */}
      <div className="flex justify-center py-1.5 md:py-1 sm:py-4">
        <Stepper activeStep={2} alternativeLabel className="w-full max-w-2xl px-2 md:px-1 sm:px-4">
          {steps.map((label) => (
            <Step key={label}>
              <CustomStepLabel>{label}</CustomStepLabel>
            </Step>
          ))}
        </Stepper>
      </div>

      {/* ── Main content – tighter on mobile ── */}
      <div className="flex-grow flex flex-col items-center justify-center p-2 sm:p-4">
        <h2 className="text-sm sm:text-xl md:text-2xl font-bold mb-2 sm:mb-6 text-gray-800">
          Choose Payment Method
        </h2>

        <form
          onSubmit={handleSubmit}
          className="bg-white p-3 sm:p-6 md:p-8 rounded-xl shadow-md w-full max-w-lg space-y-3 sm:space-y-6"
        >
          {/* Paystack */}
          <label className="flex items-center p-2 sm:p-4 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
            <input
              type="radio"
              name="payment"
              value="paystack"
              checked={selectedPayment === "paystack"}
              onChange={(e) => setSelectedPayment(e.target.value)}
              className="w-5 md:w-4 h-5 md:h-4 sm:w-5 sm:h-5 text-blue-600 flex-shrink-0 text-base"
            />
            <div className="ml-2 sm:ml-4">
              <span className="block text-sm md:text-xs sm:text-base font-semibold text-gray-700">
                Paystack (Card / Bank Transfer / USSD)
              </span>
              <span className="text-[10px] sm:text-sm text-gray-500">
                Secure online payment verified before dispatch
              </span>
            </div>
          </label>

          {/* Customer Wallet */}
          <label className="flex items-center p-2 sm:p-4 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
            <input
              type="radio"
              name="payment"
              value="wallet"
              checked={selectedPayment === "wallet"}
              onChange={(e) => setSelectedPayment(e.target.value)}
              className="w-5 md:w-4 h-5 md:h-4 sm:w-5 sm:h-5 text-blue-600 flex-shrink-0 text-base"
            />
            <div className="ml-2 sm:ml-4">
              <span className="block text-sm md:text-xs sm:text-base font-semibold text-gray-700">
                Wallet Balance
              </span>
              <span className="text-[10px] sm:text-sm text-gray-500">
                Pay instantly from your AbuadSupply customer wallet
              </span>
            </div>
          </label>

          {/* Cash On Delivery */}
          <label className="flex items-center p-2 sm:p-4 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
            <input
              type="radio"
              name="payment"
              value="cash-on-delivery"
              checked={selectedPayment === "cash-on-delivery"}
              onChange={(e) => setSelectedPayment(e.target.value)}
              className="w-5 md:w-4 h-5 md:h-4 sm:w-5 sm:h-5 text-blue-600 flex-shrink-0 text-base"
            />
            <div className="ml-2 sm:ml-4">
              <span className="block text-sm md:text-xs sm:text-base font-semibold text-gray-700">
                Cash On Delivery
              </span>
              <span className="text-[10px] sm:text-sm text-gray-500">
                Pay when your order arrives
              </span>
            </div>
          </label>

          {/* Submit Button – smaller on mobile */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-blue-600 text-white font-bold py-2 sm:py-3 md:py-4 rounded-lg hover:bg-blue-700 transition-transform active:scale-95 disabled:opacity-70 disabled:pointer-events-none flex justify-center items-center text-sm md:text-xs sm:text-base"
          >
            {isSubmitting ? (
              <>
                <svg className="animate-spin -ml-1 mr-1 h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 sm:h-5 sm:w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Loading...
              </>
            ) : (
              "Continue →"
            )}
          </button>
        </form>
      </div>

      <Footer />
    </div>
  );
};

export async function getServerSideProps() {
  try {
    const categoriesRes = await axios
      .get(`/api/categories`)
      .catch((err) => {
        console.error("Categories Fetch Error:", err.message);
        return null;
      });

    return {
      props: {
        categories: categoriesRes?.data?.categories || [],
      },
    };
  } catch (error) {
    console.error("Critical Error in getServerSideProps:", error.message);
    return { props: { categories: [] } };
  }
}

export default PaymentMethod;