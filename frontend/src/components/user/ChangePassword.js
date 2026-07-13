import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { Lock, Eye, EyeOff, CheckCircle } from 'lucide-react';
import { changePassword } from '@/redux/slices/userSlice';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
    <div className="w-full flex justify-center items-center min-h-[85vh] bg-gray-50/50 px-4 py-12 font-sans">
      <Card className="w-full max-w-md shadow-sm border-gray-200 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-primary/10 to-transparent rounded-bl-full pointer-events-none" />
        
        <CardHeader className="text-center pb-8 pt-8">
          <div className="mx-auto inline-flex items-center justify-center w-12 h-12 bg-primary/10 text-primary rounded-xl mb-5 shadow-inner">
            <Lock className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-gray-900">Security Credentials</CardTitle>
          <CardDescription className="max-w-[280px] mx-auto mt-2 text-base">
            Update your authentication key to maintain account safety.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={passwordChangeHandler} className="space-y-5">
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Current Password</Label>
              <div className="relative">
                <Input
                  type={showOld ? "text" : "password"}
                  required
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pr-10 h-11 bg-gray-50/50 focus-visible:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowOld(!showOld)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showOld ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <div className="w-full h-px bg-gray-100 my-4" />

            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-gray-500">New Password</Label>
              <div className="relative">
                <Input
                  type={showNew ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="pr-10 h-11 bg-gray-50/50 focus-visible:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showNew ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Confirm New Password</Label>
              <div className="relative">
                <Input
                  type={showConfirm ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className={`pr-10 h-11 bg-gray-50/50 focus-visible:bg-white ${confirmPassword && newPassword !== confirmPassword ? 'border-red-300 focus-visible:ring-red-500' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showConfirm ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              
              {confirmPassword && (
                <p className={`text-xs mt-2 flex items-center gap-1.5 ${newPassword === confirmPassword ? 'text-emerald-600' : 'text-red-500'}`}>
                  {newPassword === confirmPassword ? (
                    <><CheckCircle className="h-3.5 w-3.5" /> Passwords match</>
                  ) : (
                    "• Passwords do not match yet"
                  )}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-4 h-12 text-sm font-medium transition-transform active:scale-[0.99] bg-gray-900 text-white hover:bg-gray-800"
            >
              {isSubmitting ? (
                <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                "Save New Password"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default ChangePassword;