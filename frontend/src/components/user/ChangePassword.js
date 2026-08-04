import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { Lock, Eye, EyeOff, CheckCircle } from 'lucide-react';
import { changePassword } from '@/redux/slices/userSlice';
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const ChangePassword = () => {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const dispatch = useDispatch();

  const passwordChangeHandler = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) return toast.error("Passwords don't match!");
    if (newPassword.length < 8) return toast.error("Minimum 8 characters.");
    setIsSubmitting(true);
    try {
      const result = await dispatch(changePassword({ oldPassword, newPassword, confirmPassword }));
      if (result.type === 'user/changePassword/fulfilled') {
        toast.success(result.payload?.message || "Password updated!");
        setOldPassword(""); setNewPassword(""); setConfirmPassword("");
      } else {
        toast.error(result.payload || "Failed to update.");
      }
    } catch { toast.error("Unexpected error."); } finally { setIsSubmitting(false); }
  };

  return (
    <div className="flex justify-center items-center min-h-[70vh] bg-gray-50/50 px-2 py-4">
      <Card className="w-full max-w-sm shadow-sm border-gray-200">
        {/* header – minimal */}
        <div className="text-center pt-4 pb-2">
          <div className="inline-flex items-center justify-center w-10 h-10 bg-primary/10 text-primary rounded-xl mb-2">
            <Lock className="h-5 w-5" />
          </div>
          <h2 className="text-sm font-bold text-gray-900">Security</h2>
          <p className="text-[10px] text-gray-500">Update your password</p>
        </div>

        <CardContent className="p-3 pt-0">
          <form onSubmit={passwordChangeHandler} className="space-y-2.5">
            {/* Current Password */}
            <div className="space-y-0.5">
              <label className="text-[8px] font-semibold uppercase tracking-wider text-gray-500">Current</label>
              <div className="relative">
                <Input
                  type={showOld ? "text" : "password"}
                  required
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pr-8 h-8 text-sm md:text-xs bg-gray-50/50 focus-visible:bg-white rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => setShowOld(!showOld)}
                  className="absolute right-2 top-1.5 text-gray-400 hover:text-gray-600"
                >
                  {showOld ? <EyeOff className="h-5 md:h-4 w-5 md:w-4" /> : <Eye className="h-5 md:h-4 w-5 md:w-4" />}
                </button>
              </div>
            </div>

            <div className="h-px bg-gray-100 my-1" />

            {/* New Password */}
            <div className="space-y-0.5">
              <label className="text-[8px] font-semibold uppercase tracking-wider text-gray-500">New</label>
              <div className="relative">
                <Input
                  type={showNew ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 chars"
                  className="pr-8 h-8 text-sm md:text-xs bg-gray-50/50 focus-visible:bg-white rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-2 top-1.5 text-gray-400 hover:text-gray-600"
                >
                  {showNew ? <EyeOff className="h-5 md:h-4 w-5 md:w-4" /> : <Eye className="h-5 md:h-4 w-5 md:w-4" />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-0.5">
              <label className="text-[8px] font-semibold uppercase tracking-wider text-gray-500">Confirm</label>
              <div className="relative">
                <Input
                  type={showConfirm ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter"
                  className={`pr-8 h-8 text-xs bg-gray-50/50 focus-visible:bg-white rounded-lg ${confirmPassword && newPassword !== confirmPassword ? 'border-red-300' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-2 top-1.5 text-gray-400 hover:text-gray-600"
                >
                  {showConfirm ? <EyeOff className="h-5 md:h-4 w-5 md:w-4" /> : <Eye className="h-5 md:h-4 w-5 md:w-4" />}
                </button>
              </div>
              {confirmPassword && (
                <p className={`text-[9px] mt-0.5 flex items-center gap-1 ${newPassword === confirmPassword ? 'text-emerald-600' : 'text-red-500'}`}>
                  {newPassword === confirmPassword ? <><CheckCircle className="h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3" /> Match</> : "✗ Mismatch"}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-8 text-sm md:text-xs font-medium rounded-lg bg-gray-900 text-white hover:bg-gray-800 transition active:scale-[0.98]"
            >
              {isSubmitting ? <div className="h-5 md:h-4 w-5 md:w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Update"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default ChangePassword;