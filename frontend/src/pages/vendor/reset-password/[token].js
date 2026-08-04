// pages/vendor/reset-password/[token].js
import React, { useState } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { resetVendorPassword } from "@/redux/slices/vendorSlice";
import { FaLock, FaKey, FaArrowLeft } from "react-icons/fa";
import Link from "next/link";

const VendorResetPassword = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { token } = router.query;

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleReset = async (e) => {
    e.preventDefault();

    if (!newPassword || !confirmPassword) {
      toast.error("Please fill out all fields");
      return;
    }

    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    try {
      setLoading(true);
      const result = await dispatch(
        resetVendorPassword({ token, newPassword, confirmPassword })
      );

      if (resetVendorPassword.fulfilled.match(result)) {
        toast.success(result.payload.message || "Password reset successfully!");
        router.push("/vendor/login");
      } else {
        toast.error(result.payload || "Password reset failed");
      }
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Reset Vendor Password</title>
        <meta name="description" content="Reset your vendor account password securely." />
      </Head>
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 px-3 sm:px-4 py-6">
        <div className="max-w-sm sm:max-w-md w-full bg-white rounded-2xl shadow-lg border border-gray-100 p-5 sm:p-8">
          {/* Logo/Icon */}
          <div className="flex flex-col items-center mb-5 sm:mb-7">
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-blue-100 rounded-full flex items-center justify-center mb-3">
              <FaLock className="text-blue-600 text-xl sm:text-2xl" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-800">
              Reset Password
            </h2>
            <p className="text-sm md:text-xs sm:text-sm text-gray-500 mt-1 text-center">
              Enter your new vendor password below
            </p>
          </div>

          <form onSubmit={handleReset} className="space-y-3.5 sm:space-y-4">
            {/* New Password */}
            <div>
              <label className="block text-sm md:text-xs sm:text-sm font-medium text-gray-700 mb-1">
                New Password
              </label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                  <FaKey className="text-sm md:text-xs sm:text-sm" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  className="w-full pl-9 pr-10 py-2 sm:py-2.5 sm:text-base border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-gray-50/50 text-base md:text-sm"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-sm md:text-xs sm:text-sm"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm md:text-xs sm:text-sm font-medium text-gray-700 mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                  <FaKey className="text-sm md:text-xs sm:text-sm" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  className="w-full pl-9 pr-10 py-2 sm:py-2.5 sm:text-base border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-gray-50/50 text-base md:text-sm"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="••••••••"
                />
              </div>
              <p className="text-[10px] sm:text-xs text-gray-400 mt-1.5">
                Must be at least 6 characters
              </p>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 sm:py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed text-sm sm:text-base mt-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 md:h-4 w-5 md:w-4 sm:h-5 sm:w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Resetting...
                </>
              ) : (
                "Reset Password"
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

export default VendorResetPassword;