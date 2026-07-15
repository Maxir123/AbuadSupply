// components/admin/AdminProfileSettings.js
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector }from "react-redux";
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
      dispatch(fetchAdminProfile());
    } catch {} finally { setSaving(false); }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-40">
        <Loader2 className="animate-spin h-5 w-5 text-gray-400" />
      </div>
    );
  }

  return (
    <div className="p-1 sm:p-1.5 rounded-lg border border-gray-100 bg-white shadow-sm">
      <h2 className="text-[9px] sm:text-xs font-bold text-gray-800">Profile Settings</h2>
      <p className="text-[7px] sm:text-[8px] text-gray-400 mb-1">Manage your personal info</p>
      <hr className="mb-1.5 border-gray-100" />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        <div className="space-y-0.5">
          <label className="text-[8px] sm:text-[9px] font-medium text-gray-700">Full Name</label>
          <div className="relative">
            <User className="absolute left-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-gray-400" />
            <Input
              className="pl-5 h-6 text-[8px] px-1.5 rounded"
              name="name"
              value={profile.name}
              onChange={handleChange}
            />
          </div>
        </div>
        <div className="space-y-0.5">
          <label className="text-[8px] sm:text-[9px] font-medium text-gray-700">Email</label>
          <div className="relative">
            <Mail className="absolute left-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-gray-400" />
            <Input
              type="email"
              className="pl-5 h-6 text-[8px] px-1.5 rounded"
              name="email"
              value={profile.email}
              onChange={handleChange}
            />
          </div>
        </div>
        <div className="space-y-0.5">
          <label className="text-[8px] sm:text-[9px] font-medium text-gray-700">Phone</label>
          <div className="relative">
            <Phone className="absolute left-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-gray-400" />
            <Input
              className="pl-5 h-6 text-[8px] px-1.5 rounded"
              name="phoneNumber"
              value={profile.phoneNumber}
              onChange={handleChange}
            />
          </div>
        </div>
        <div className="space-y-0.5">
          <label className="text-[8px] sm:text-[9px] font-medium text-gray-700">Password</label>
          <div className="relative">
            <Lock className="absolute left-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-gray-400" />
            <Input
              type="password"
              className="pl-5 h-6 text-[8px] px-1.5 rounded"
              name="password"
              value={profile.password}
              onChange={handleChange}
            />
          </div>
          <p className="text-[6px] text-gray-400">Leave blank to keep current</p>
        </div>
      </div>

      {/* Avatar – compact */}
      <div className="mt-2">
        <h3 className="text-[8px] font-medium text-gray-700 mb-0.5">Avatar</h3>
        <div className="flex items-center gap-1.5 p-1 bg-gray-50 rounded border border-dashed border-gray-200">
          {avatarPreview && (
            <div className="relative w-10 h-10 shrink-0">
              <Image
                src={avatarPreview}
                alt="Avatar"
                fill
                sizes="40px"
                className="rounded-full object-cover"
                unoptimized
              />
            </div>
          )}
          <Button
            variant="outline"
            size="sm"
            className="h-6 text-[8px] px-1.5"
            onClick={() => document.getElementById('avatar-upload').click()}
          >
            <Upload className="h-3 w-3 mr-0.5" />
            Upload
          </Button>
          <input id="avatar-upload" type="file" className="hidden" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarChange} />
          <span className="text-[6px] text-gray-400">Max 2MB</span>
        </div>
      </div>

      <div className="flex justify-end pt-1.5">
        <Button
          onClick={handleUpdate}
          disabled={saving}
          className="w-full sm:w-auto h-6 text-[8px] px-2 rounded"
        >
          {saving ? (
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
  );
};

export default ProfileSettings;