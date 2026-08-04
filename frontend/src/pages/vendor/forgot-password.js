import React, { useState } from "react";
import { toast } from "react-toastify";
import Head from "next/head";
import { useDispatch } from "react-redux";
import { forgotVendorPassword } from "@/redux/slices/vendorSlice";
import Link from "next/link";
import { FaEnvelope, FaArrowLeft } from "react-icons/fa";

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();

  const handleForgotPassword = async (e) => {
    e.preventDefault();

    if (!email) {
      toast.error("Please enter your email.");
      return;
    }

    try {
      setLoading(true);
      const result = await dispatch(forgotVendorPassword(email));

      if (result.type === "vendor/forgotVendorPassword/fulfilled") {
        toast.success("Password reset link sent to your email.");
        setEmail("");
      } else {
        toast.error(result.payload || "Something went wrong.");
      }
    } catch (error) {
      console.error("Error:", error);
      toast.error("Failed to send reset email.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Forgot Vendor Password</title>
        <meta name="description" content="Reset your vendor password by entering your email address." />
      </Head>

      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 px-3 sm:px-4 py-6">
        <div className="w-full max-w-sm sm:max-w-md bg-white rounded-2xl shadow-lg border border-gray-100 p-5 sm:p-8">
          {/* Icon & Heading */}
          <div className="flex flex-col items-center mb-5 sm:mb-7">
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-blue-100 rounded-full flex items-center justify-center mb-3">
              <FaEnvelope className="text-blue-600 text-xl sm:text-2xl" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-800">
              Forgot Password?
            </h2>
            <p className="text-sm md:text-xs sm:text-sm text-gray-500 mt-1 text-center">
              Enter your vendor email and we&apos;ll send you a reset link.
            </p>
          </div>

          <form onSubmit={handleForgotPassword} className="space-y-4 sm:space-y-5">
            <div>
              <label className="block text-sm md:text-xs sm:text-sm font-medium text-gray-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                  <FaEnvelope className="text-sm md:text-xs sm:text-sm" />
                </div>
                <input className="text-base"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="vendor@example.com"
                  className="w-full pl-9 pr-3 py-2 sm:py-2.5 text-sm sm:text-base border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-gray-50/50"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 sm:py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed text-sm sm:text-base"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 md:h-4 w-5 md:w-4 sm:h-5 sm:w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Sending...
                </>
              ) : (
                "Send Reset Link"
              )}
            </button>
          </form>

          {/* Back to Login */}
          <div className="mt-5 text-center">
            <Link
              href="/vendor/login"
              className="inline-flex items-center gap-1.5 text-sm md:text-xs sm:text-sm text-gray-500 hover:text-blue-600 transition-colors"
            >
              <FaArrowLeft className="text-[10px] sm:text-xs" />
              Back to Vendor Login
            </Link>
          </div>
        </div>
      </div>
    </>
  );
};

export default ForgotPasswordPage;