// components/admin/AdminProfileSettings.js
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAdminProfile, updateAdminProfile } from "@/redux/adminSlice";
import { toast } from "react-toastify";
import Image from "next/image";
import { Upload, User, Mail, Phone, Lock, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const ProfileSettings = () => {
  const dispatch = useDispatch();
  const { adminInfo, isLoading, error, successMessage } = useSelector((state) => state.admin);

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phoneNumber: "",
    avatar: "",
    password: "",
  });
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dispatch(fetchAdminProfile());
  }, [dispatch]);

  useEffect(() => {
    if (adminInfo) {
      setProfile({
        name: adminInfo.name || "",
        email: adminInfo.email || "",
        phoneNumber: adminInfo.phoneNumber || "",
        avatar: adminInfo.avatar?.url || "",
        password: "",
      });
      setAvatarPreview(adminInfo.avatar?.url || null);
    }
  }, [adminInfo]);

  useEffect(() => {
    if (successMessage) toast.success(successMessage);
    if (error) toast.error(error);
  }, [successMessage, error]);

  const handleChange = (e) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type and size
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Only JPEG, PNG, or WEBP images are allowed");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Avatar must be less than 2MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (reader.readyState === 2) {
        setAvatarPreview(reader.result);
        setProfile({ ...profile, avatar: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUpdate = async () => {
    setSaving(true);
    const updatedProfile = { ...profile };
    if (!updatedProfile.password) delete updatedProfile.password;
    try {
      await dispatch(updateAdminProfile(updatedProfile)).unwrap();
      // After successful update, fetch the latest profile to refresh avatar
      dispatch(fetchAdminProfile());
    } catch (err) {
      // Error already handled by slice
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[300px]">
        <Loader2 className="animate-spin h-8 w-8 text-gray-500" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 rounded-xl border border-gray-100 bg-white">
      <h2 className="text-xl font-bold mb-1">Profile Settings</h2>
      <p className="text-sm text-gray-500 mb-6">Manage your personal information and avatar</p>

      <hr className="mb-6 border-gray-200" />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
            Full Name
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <User className="h-4 w-4 text-gray-500" />
            </div>
            <Input
              className="pl-10"
              name="name"
              value={profile.name}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
            Email Address
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Mail className="h-4 w-4 text-gray-500" />
            </div>
            <Input
              type="email"
              className="pl-10"
              name="email"
              value={profile.email}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
            Phone Number
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Phone className="h-4 w-4 text-gray-500" />
            </div>
            <Input
              className="pl-10"
              name="phoneNumber"
              value={profile.phoneNumber}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
            Password
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Lock className="h-4 w-4 text-gray-500" />
            </div>
            <Input
              type="password"
              className="pl-10"
              name="password"
              value={profile.password}
              onChange={handleChange}
            />
          </div>
          <p className="text-xs text-gray-500">Leave blank to keep current password</p>
        </div>
      </div>

      {/* Avatar Upload Section */}
      <div className="mt-8">
        <h3 className="text-base font-medium mb-2">Avatar</h3>
        <div className="flex flex-col sm:flex-row items-center gap-6 p-4 bg-gray-50 rounded-lg border border-dashed border-gray-300">
          {avatarPreview && (
            <div className="relative w-20 h-20 shrink-0">
              <Image
                src={avatarPreview}
                alt="Avatar Preview"
                fill
                sizes="80px"
                className="rounded-full object-cover"
                unoptimized
              />
            </div>
          )}
          <div className="flex-1 text-center sm:text-left">
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => document.getElementById('avatar-upload').click()}
            >
              <Upload className="h-4 w-4 mr-2" />
              Upload Avatar
            </Button>
            <input
              id="avatar-upload"
              type="file"
              className="hidden"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarChange}
            />
            <span className="block mt-2 text-xs text-gray-500">
              Recommended size: 200x200px. Max 2MB. JPEG, PNG, WEBP.
            </span>
          </div>
        </div>
      </div>

      <div className="mt-8 flex justify-end">
        <Button
          onClick={handleUpdate}
          disabled={saving}
          className="w-full sm:w-auto"
        >
          {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {saving ? "Updating..." : "Update Profile"}
        </Button>
      </div>
    </div>
  );
};

export default ProfileSettings;