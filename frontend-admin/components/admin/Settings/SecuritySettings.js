import React, { useState } from "react";
import { Lock, Key, CheckCircle, Loader2 } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { updateAdminSecurity } from "@/redux/adminSlice";
import { toast } from "react-toastify";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const SecuritySettings = () => {
  const dispatch = useDispatch();
  const { isLoading } = useSelector((state) => state.admin);
  const [securityData, setSecurityData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    setSecurityData({ ...securityData, [e.target.name]: e.target.value });
  };

  const handleUpdate = async () => {
    const { currentPassword, newPassword, confirmNewPassword } = securityData;

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      toast.error("All fields are required.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters.");
      return;
    }

    setSaving(true);
    try {
      await dispatch(updateAdminSecurity(securityData)).unwrap();
      toast.success("Password updated!");
      setSecurityData({
        currentPassword: "",
        newPassword: "",
        confirmNewPassword: "",
      });
    } catch (error) {
      toast.error(error || "Password update failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-1 sm:p-1.5 rounded-lg border border-gray-100 bg-white shadow-sm">
      <h2 className="text-[9px] sm:text-xs font-bold text-gray-800">Security Settings</h2>
      <p className="text-[7px] sm:text-[8px] text-gray-400 mb-1">Update your password</p>
      <hr className="mb-1.5 border-gray-100" />

      <div className="space-y-1.5 max-w-xs mx-auto">
        <div className="space-y-0.5">
          <Label htmlFor="currentPassword" className="text-[8px] sm:text-[9px] font-medium">Current</Label>
          <div className="relative">
            <Lock className="absolute left-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-gray-400" />
            <Input
              id="currentPassword"
              name="currentPassword"
              type="password"
              value={securityData.currentPassword}
              onChange={handleChange}
              className="pl-5 h-6 text-[8px] px-1.5 rounded"
            />
          </div>
        </div>

        <div className="space-y-0.5">
          <Label htmlFor="newPassword" className="text-[8px] sm:text-[9px] font-medium">New Password</Label>
          <div className="relative">
            <Key className="absolute left-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-gray-400" />
            <Input
              id="newPassword"
              name="newPassword"
              type="password"
              value={securityData.newPassword}
              onChange={handleChange}
              className="pl-5 h-6 text-[8px] px-1.5 rounded"
            />
          </div>
          <p className="text-[6px] text-gray-400">At least 6 characters</p>
        </div>

        <div className="space-y-0.5">
          <Label htmlFor="confirmNewPassword" className="text-[8px] sm:text-[9px] font-medium">Confirm</Label>
          <div className="relative">
            <CheckCircle className="absolute left-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-gray-400" />
            <Input
              id="confirmNewPassword"
              name="confirmNewPassword"
              type="password"
              value={securityData.confirmNewPassword}
              onChange={handleChange}
              className="pl-5 h-6 text-[8px] px-1.5 rounded"
            />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <Button
            onClick={handleUpdate}
            disabled={saving || isLoading}
            className="w-full sm:w-auto h-6 text-[8px] px-2 rounded"
          >
            {saving || isLoading ? (
              <>
                <Loader2 className="mr-0.5 h-3 w-3 animate-spin" />
                Updating...
              </>
            ) : (
              "Update"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default SecuritySettings;