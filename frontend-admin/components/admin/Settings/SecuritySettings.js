import React, { useState } from "react";
import { Lock, Key, CheckCircle, Loader2 } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { updateAdminSecurity } from "@/redux/adminSlice";
import { toast } from "react-toastify";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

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
      toast.error("New password and confirmation do not match.");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters long.");
      return;
    }

    setSaving(true);
    try {
      const result = await dispatch(updateAdminSecurity(securityData)).unwrap();
      toast.success("Password updated successfully!");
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
    <Card className="border-gray-100 shadow-none rounded-xl">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl font-bold">Security Settings</CardTitle>
        <CardDescription>
          Update your password to keep your account secure.
        </CardDescription>
      </CardHeader>
      
      <Separator className="mb-6" />

      <CardContent>
        <div className="max-w-md mx-auto space-y-6">
          <div className="space-y-2">
            <Label htmlFor="currentPassword">Current Password</Label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-4 w-4 text-gray-400" />
              </div>
              <Input
                id="currentPassword"
                name="currentPassword"
                type="password"
                value={securityData.currentPassword}
                onChange={handleChange}
                className="pl-10"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="newPassword">New Password</Label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Key className="h-4 w-4 text-gray-400" />
              </div>
              <Input
                id="newPassword"
                name="newPassword"
                type="password"
                value={securityData.newPassword}
                onChange={handleChange}
                className="pl-10"
              />
            </div>
            <p className="text-xs text-gray-500">At least 6 characters</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmNewPassword">Confirm New Password</Label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <CheckCircle className="h-4 w-4 text-gray-400" />
              </div>
              <Input
                id="confirmNewPassword"
                name="confirmNewPassword"
                type="password"
                value={securityData.confirmNewPassword}
                onChange={handleChange}
                className="pl-10"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <Button
              onClick={handleUpdate}
              disabled={saving || isLoading}
              className="w-full sm:w-auto"
            >
              {saving || isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Password"
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default SecuritySettings;