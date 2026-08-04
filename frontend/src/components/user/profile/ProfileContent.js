import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Camera, User, Mail, Phone, Lock, Unlock, AlertTriangle } from "lucide-react";
import { toast } from "react-toastify";

import {
  updateUserAvatar,
  updateUserInformation,
  changePassword,
} from "@/redux/slices/userSlice";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";

const ProfileContent = () => {
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.user);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (userInfo) {
      setName(userInfo.name || "");
      setEmail(userInfo.email || "");
      setPhoneNumber(userInfo.phoneNumber || "");
    }
  }, [userInfo]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!userInfo?._id) {
      toast.error("User not found.");
      return;
    }
    try {
      const result = await dispatch(
        updateUserInformation({
          id: userInfo._id,
          name,
          email,
          phoneNumber: String(phoneNumber),
        })
      );
      if (result.type === "user/updateUserInformation/fulfilled") {
        toast.success("Profile updated successfully!");
      } else {
        toast.error(result.payload || "Failed to update profile");
      }
    } catch (error) {
      toast.error(error.message || "Something went wrong");
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("Please fill all password fields");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    try {
      const result = await dispatch(
        changePassword({
          oldPassword: currentPassword,
          newPassword,
          confirmPassword,
        })
      );
      if (result.type === "user/changePassword/fulfilled") {
        toast.success("Password updated successfully!");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        toast.error(result.payload || "Failed to update password");
      }
    } catch (error) {
      toast.error(error.message || "Something went wrong");
    }
  };

  const handleImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return toast.error("No file selected.");
    if (!userInfo?._id) return toast.error("User not found.");
    try {
      const result = await dispatch(updateUserAvatar({ id: userInfo._id, avatar: file }));
      if (result.type === "user/updateUserAvatar/fulfilled") {
        toast.success("Avatar updated successfully!");
      } else {
        toast.error(result.payload || "Failed to update avatar");
      }
    } catch (error) {
      toast.error(error.message || "Something went wrong");
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-3 py-4 md:py-8">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 md:px-6 md:py-4 bg-gray-50/80 border-b border-gray-100">
          <h1 className="text-base md:text-lg font-semibold text-gray-900">Profile Settings</h1>
          <p className="text-sm md:text-xs md:text-sm text-gray-500 mt-0.5">
            Manage your personal information and security preferences
          </p>
        </div>

        {/* Missing Phone Number Banner */}
        {!userInfo?.phoneNumber && (
          <div className="mx-4 mt-4 md:mx-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
            <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-red-800">Phone Number Required</h3>
              <p className="text-sm md:text-xs text-red-700 mt-1">
                Please add your phone number. It is required for orders, deliveries, and vendor applications.
              </p>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="p-4 md:p-6 space-y-4 md:space-y-6">
          {/* Avatar */}
          <div className="flex justify-center py-2 md:py-4">
            <div className="relative group">
              <Avatar className="w-16 h-16 md:w-24 md:h-24 border-2 border-white shadow-md transition-transform group-hover:scale-105">
                <AvatarImage src={userInfo?.avatar?.url || ""} alt={name || "Profile"} />
                <AvatarFallback className="bg-blue-100 text-blue-700 text-xl md:text-3xl font-bold">
                  {userInfo?.name?.charAt(0)?.toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
              <label htmlFor="user-image" className="absolute bottom-0 right-0 cursor-pointer">
                <input className="text-base"
                  type="file"
                  id="user-image"
                  hidden
                  accept="image/*"
                  onChange={handleImage}
                />
                <div className="h-7 w-7 md:h-9 md:w-9 bg-white rounded-full flex items-center justify-center shadow-md border border-gray-200 hover:bg-gray-50 transition-colors">
                  <Camera className="h-5 md:h-4 md:h-3.5 w-5 md:w-4 md:w-3.5 text-gray-600" />
                </div>
              </label>
            </div>
          </div>

          <Separator className="my-2 md:my-4" />

          {/* Profile Form */}
          <form onSubmit={handleProfileSubmit} className="space-y-3 md:space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 md:h-4 w-5 md:w-4 text-gray-400" />
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pl-9 h-9 md:h-10 text-sm bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Full Name"
                  required
                />
              </div>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-5 md:h-4 w-5 md:w-4 text-gray-400" />
                <Input
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className={`pl-9 h-9 md:h-10 text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    !userInfo?.phoneNumber 
                      ? "bg-red-50/50 border-red-300 placeholder:text-red-300" 
                      : "bg-gray-50/50"
                  }`}
                  placeholder="Phone Number"
                  required
                />
              </div>
              <div className="relative sm:col-span-2">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 md:h-4 w-5 md:w-4 text-gray-400" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 h-9 md:h-10 text-sm bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Email Address"
                  required
                />
              </div>
            </div>
            <Button
              type="submit"
              className="w-full sm:w-auto px-6 h-9 md:h-10 text-sm bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors"
            >
              Update Profile
            </Button>
          </form>

          <Separator className="my-4 md:my-6" />

          {/* Password Form */}
          <div className="space-y-3 md:space-y-4">
            <h3 className="text-sm md:text-base font-semibold text-gray-900 flex items-center gap-2">
              <Lock className="h-5 md:h-4 w-5 md:w-4 text-blue-600" /> Change Password
            </h3>
            <form onSubmit={handlePasswordSubmit} className="space-y-3 md:space-y-4">
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 md:h-4 w-5 md:w-4 text-gray-400" />
                <Input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="pl-9 h-9 md:h-10 text-sm bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Current Password"
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                <div className="relative">
                  <Unlock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 md:h-4 w-5 md:w-4 text-gray-400" />
                  <Input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="pl-9 h-9 md:h-10 text-sm bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="New Password"
                    required
                  />
                </div>
                <div className="relative">
                  <Unlock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 md:h-4 w-5 md:w-4 text-gray-400" />
                  <Input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pl-9 h-9 md:h-10 text-sm bg-gray-50/50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Confirm Password"
                    required
                  />
                </div>
              </div>
              <Button
                type="submit"
                variant="outline"
                className="w-full sm:w-auto px-6 h-9 md:h-10 text-sm border-gray-300 hover:bg-gray-50 transition-colors"
              >
                Update Password
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileContent;