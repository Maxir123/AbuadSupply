import React, { useState } from "react";
import { Lock, Key, CheckCircle, Loader2 } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { updateAdminSecurity } from "@/redux/adminSlice";
import InlineAlert from "@/components/common/InlineAlert";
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
  const [alert, setAlert] = useState(null);

  const handleChange = (e) => {
    setSecurityData({ ...securityData, [e.target.name]: e.target.value });
  };

  const handleUpdate = async () => {
    const { currentPassword, newPassword, confirmNewPassword } = securityData;

    setAlert(null);
    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setAlert({ type: "error", message: "All fields are required." });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setAlert({ type: "error", message: "Passwords do not match." });
      return;
    }
    if (newPassword.length < 6) {
      setAlert({ type: "error", message: "New password must be at least 6 characters." });
      return;
    }

    setSaving(true);
    try {
      await dispatch(updateAdminSecurity(securityData)).unwrap();
      setAlert({ type: "success", message: "Password updated!" });
      setSecurityData({
        currentPassword: "",
        newPassword: "",
        confirmNewPassword: "",
      });
    } catch (error) {
      setAlert({ type: "error", message: error || "Password update failed." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-1 sm:p-1.5 md:p-3 lg:p-4 rounded-lg border border-gray-100 bg-white shadow-sm">
      <h2 className="text-[9px] sm:text-xs md:text-sm font-bold text-gray-800">
        Security Settings
      </h2>
      <p className="text-[7px] sm:text-[8px] md:text-xs text-gray-400 mb-1 sm:mb-1.5 md:mb-2">
        Update your password
      </p>

      <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

      <hr className="mb-1.5 sm:mb-2 md:mb-3 border-gray-100" />

      <div className="space-y-1.5 sm:space-y-2 md:space-y-3">
        <div className="space-y-0.5 sm:space-y-1">
          <Label htmlFor="currentPassword" className="text-[8px] sm:text-[9px] md:text-sm font-medium">
            Current Password
          </Label>
          <div className="relative">
            <Lock className="absolute left-1.5 sm:left-2 md:left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 sm:h-3.5 sm:w-3.5 md:h-4 md:w-4 text-gray-400" />
            <Input
              id="currentPassword"
              name="currentPassword"
              type="password"
              value={securityData.currentPassword}
              onChange={handleChange}
              className="pl-5 sm:pl-6 md:pl-7 h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 md:px-3 rounded"
            />
          </div>
        </div>

        <div className="space-y-0.5 sm:space-y-1">
          <Label htmlFor="newPassword" className="text-[8px] sm:text-[9px] md:text-sm font-medium">
            New Password
          </Label>
          <div className="relative">
            <Key className="absolute left-1.5 sm:left-2 md:left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 sm:h-3.5 sm:w-3.5 md:h-4 md:w-4 text-gray-400" />
            <Input
              id="newPassword"
              name="newPassword"
              type="password"
              value={securityData.newPassword}
              onChange={handleChange}
              className="pl-5 sm:pl-6 md:pl-7 h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 md:px-3 rounded"
            />
          </div>
          <p className="text-[6px] sm:text-[7px] md:text-xs text-gray-400">
            At least 6 characters
          </p>
        </div>

        <div className="space-y-0.5 sm:space-y-1">
          <Label htmlFor="confirmNewPassword" className="text-[8px] sm:text-[9px] md:text-sm font-medium">
            Confirm New Password
          </Label>
          <div className="relative">
            <CheckCircle className="absolute left-1.5 sm:left-2 md:left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 sm:h-3.5 sm:w-3.5 md:h-4 md:w-4 text-gray-400" />
            <Input
              id="confirmNewPassword"
              name="confirmNewPassword"
              type="password"
              value={securityData.confirmNewPassword}
              onChange={handleChange}
              className="pl-5 sm:pl-6 md:pl-7 h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 md:px-3 rounded"
            />
          </div>
        </div>

        <div className="flex justify-end pt-1 sm:pt-1.5 md:pt-2">
          <Button
            onClick={handleUpdate}
            disabled={saving || isLoading}
            className="w-full sm:w-auto h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-2 sm:px-3 md:px-4 rounded"
          >
            {saving || isLoading ? (
              <>
                <Loader2 className="mr-0.5 sm:mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 md:h-4 md:w-4 animate-spin" />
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