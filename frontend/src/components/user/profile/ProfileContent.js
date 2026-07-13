import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Camera, User, Mail, Phone, Lock, Unlock } from "lucide-react";
import { toast } from "react-toastify";

import {
  updateUserAvatar,
  updateUserInformation,
  changePassword,
} from "@/redux/slices/userSlice";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";

const ProfileContent = () => {
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.user);

  const [mounted, setMounted] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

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

  if (!mounted) return null;

  return (
    <div className="w-full max-w-4xl mx-auto md:mt-6 mb-10 px-2 sm:px-4">
      <Card className="shadow-sm border-gray-200">
        <CardHeader className="bg-gray-50/50 border-b border-gray-100 rounded-t-xl px-6 py-8">
          <CardTitle className="text-2xl font-bold tracking-tight text-gray-900">Profile Settings</CardTitle>
          <CardDescription className="text-gray-500 mt-1 text-base">
            Manage your personal information and security preferences
          </CardDescription>
        </CardHeader>

        <CardContent className="p-6 sm:p-8">
          <div className="flex justify-center mb-10">
            <div className="relative group">
              <Avatar className="h-32 w-32 sm:h-36 sm:w-36 border-4 border-white shadow-lg transition-transform duration-300 group-hover:scale-105">
                <AvatarImage src={userInfo?.avatar?.url || ""} alt={name || "Profile"} />
                <AvatarFallback className="bg-primary/10 text-primary text-3xl font-bold">
                  {userInfo?.name?.charAt(0)?.toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
              <label htmlFor="user-image" className="absolute bottom-1 right-1 cursor-pointer">
                <input type="file" id="user-image" hidden accept="image/*" onChange={handleImage} />
                <div className="h-10 w-10 bg-white rounded-full flex items-center justify-center shadow-md border border-gray-100 transition-all hover:bg-gray-50 hover:scale-110">
                  <Camera className="h-5 w-5 text-gray-700" />
                </div>
              </label>
            </div>
          </div>

          <Separator className="mb-8" />

          <form onSubmit={handleProfileSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input 
                    id="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="pl-10 bg-gray-50/50 focus-visible:bg-white h-11"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input 
                    id="phone"
                    required
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="pl-10 bg-gray-50/50 focus-visible:bg-white h-11"
                  />
                </div>
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="email">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input 
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 bg-gray-50/50 focus-visible:bg-white h-11"
                  />
                </div>
              </div>
            </div>

            <Button type="submit" className="w-full md:w-auto h-11 px-8">
              Update Profile
            </Button>
          </form>

          <Separator className="my-10" />

          <div className="flex items-center gap-2 mb-6 text-gray-900">
            <Lock className="h-5 w-5 text-primary" />
            <h3 className="text-xl font-semibold tracking-tight">Change Password</h3>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="current-password">Current Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input 
                  id="current-password"
                  type="password"
                  required
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="pl-10 bg-gray-50/50 focus-visible:bg-white h-11"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="new-password">New Password</Label>
                <div className="relative">
                  <Unlock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input 
                    id="new-password"
                    type="password"
                    required
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="pl-10 bg-gray-50/50 focus-visible:bg-white h-11"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm Password</Label>
                <div className="relative">
                  <Unlock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input 
                    id="confirm-password"
                    type="password"
                    required
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pl-10 bg-gray-50/50 focus-visible:bg-white h-11"
                  />
                </div>
              </div>
            </div>

            <Button type="submit" variant="secondary" className="w-full md:w-auto h-11 px-8 bg-gray-900 text-white hover:bg-gray-800">
              Update Password
            </Button>
          </form>

        </CardContent>
      </Card>
    </div>
  );
};

export default ProfileContent;
