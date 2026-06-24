import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Icons
import { FiLock, FiEye, FiEyeOff, FiCheckCircle } from 'react-icons/fi';
import { IoIosArrowRoundBack } from 'react-icons/io';
import Link from 'next/link';

// Local imports
import { changePassword } from '@/redux/slices/userSlice';
import styles from '@/styles/styles';

const ChangePassword = () => {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  // Visibility states for individual fields
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const dispatch = useDispatch();

  const passwordChangeHandler = async (e) => {
    e.preventDefault();

    // 💡 Instant client-side validation check
    if (newPassword !== confirmPassword) {
      return toast.error("New passwords do not match!");
    }

    if (newPassword.length < 8) {
      return toast.error("New password must be at least 8 characters long.");
    }

    setIsSubmitting(true);
    try {
      const result = await dispatch(changePassword({ oldPassword, newPassword, confirmPassword }));

      if (result.type === 'user/changePassword/fulfilled') {
        toast.success(result.payload?.message || "Password updated successfully!");
        // Clear form only on success
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else if (result.type === 'user/changePassword/rejected') {
        toast.error(result.payload || "Failed to update password.");
      }
    } catch (err) {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full flex justify-center items-center min-h-[85vh] bg-[#f8f9fa] px-4 py-12 font-sans">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8 relative">
        
        {/* Decorative subtle background mesh */}
        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-blue-50 to-transparent rounded-bl-full pointer-events-none" />

        {/* Header section */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-blue-50 text-blue-600 rounded-xl mb-4 shadow-inner">
            <FiLock size={22} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Security Credentials</h1>
          <p className="text-sm text-gray-500 mt-1.5 max-w-[280px] mx-auto">
            Update your authentication key to maintain account safety.
          </p>
        </div>

        {/* Update Form */}
        <form onSubmit={passwordChangeHandler} className="space-y-5">
          
          {/* Current Password Field */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
              Current Password
            </label>
            <div className="relative">
              <input
                type={showOld ? "text" : "password"}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900 transition-all pr-11"
                required
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowOld(!showOld)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-700 transition-colors"
              >
                {showOld ? <FiEyeOff size={16} /> : <FiEye size={16} />}
              </button>
            </div>
          </div>

          <div className="w-full h-[1px] bg-gray-100 my-2" />

          {/* New Password Field */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
              New Password
            </label>
            <div className="relative">
              <input
                type={showNew ? "text" : "password"}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900 transition-all pr-11"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-700 transition-colors"
              >
                {showNew ? <FiEyeOff size={16} /> : <FiEye size={16} />}
              </button>
            </div>
          </div>

          {/* Confirm New Password Field */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
              Confirm New Password
            </label>
            <div className="relative">
              <input
                type={showConfirm ? "text" : "password"}
                className={`w-full px-4 py-2.5 rounded-xl border bg-white text-sm text-gray-900 placeholder-gray-400 focus:outline-none transition-all pr-11 ${
                  confirmPassword && newPassword !== confirmPassword
                    ? 'border-red-300 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                    : 'border-gray-200 focus:border-gray-900 focus:ring-1 focus:ring-gray-900'
                }`}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-700 transition-colors"
              >
                {showConfirm ? <FiEyeOff size={16} /> : <FiEye size={16} />}
              </button>
            </div>
            
            {/* Real-time Matching Indicator status line */}
            {confirmPassword && (
              <p className={`text-xs mt-1.5 flex items-center gap-1 ${
                newPassword === confirmPassword ? 'text-emerald-600' : 'text-red-500'
              }`}>
                {newPassword === confirmPassword ? (
                  <>
                    <FiCheckCircle size={12} /> Passwords match
                  </>
                ) : (
                  "• Passwords do not match yet"
                )}
              </p>
            )}
          </div>

          {/* Dynamic Action Submission Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 py-3 px-4 bg-gray-900 hover:bg-gray-800 text-white text-sm font-medium rounded-xl transition duration-200 focus:outline-none transform active:scale-[0.99] disabled:opacity-50 shadow-sm flex justify-center items-center gap-2"
          >
            {isSubmitting ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              "Save New Password"
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChangePassword;