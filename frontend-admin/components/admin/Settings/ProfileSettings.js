import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAdminProfile, updateAdminProfile } from "@/redux/adminSlice";
import InlineAlert from "@/components/common/InlineAlert";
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
  const [alert, setAlert] = useState(null);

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
    if (successMessage) setAlert({ type: "success", message: successMessage });
    if (error) setAlert({ type: "error", message: error });
  }, [successMessage, error]);

  const handleChange = (e) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setAlert({ type: "error", message: "Only JPEG, PNG, or WEBP images are allowed" });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setAlert({ type: "error", message: "Avatar must be less than 2MB" });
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
    } catch {} finally { 
      setSaving(false); 
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64 bg-card rounded-xl border border-border">
        <Loader2 className="animate-spin h-8 w-8 text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 rounded-xl border border-border bg-card shadow-xs space-y-5 select-none">
      {/* ── Header ── */}
      <div>
        <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground">
          Profile Settings
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
          Manage your personal account information and security credentials
        </p>
      </div>
      <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />
      <hr className="border-border" />

      {/* ── Form Fields Grid ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Full Name */}
        <div className="space-y-1.5">
          <label className="text-xs sm:text-sm font-semibold text-foreground">
            Full Name
          </label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-9 h-9 sm:h-10 text-xs sm:text-sm rounded-lg"
              name="name"
              placeholder="Enter your full name"
              value={profile.name}
              onChange={handleChange}
            />
          </div>
        </div>

        {/* Email */}
        <div className="space-y-1.5">
          <label className="text-xs sm:text-sm font-semibold text-foreground">
            Email Address
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="email"
              className="pl-9 h-9 sm:h-10 text-xs sm:text-sm rounded-lg"
              name="email"
              placeholder="admin@abuadsupply.com"
              value={profile.email}
              onChange={handleChange}
            />
          </div>
        </div>

        {/* Phone */}
        <div className="space-y-1.5">
          <label className="text-xs sm:text-sm font-semibold text-foreground">
            Phone Number
          </label>
          <div className="relative">
            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-9 h-9 sm:h-10 text-xs sm:text-sm rounded-lg"
              name="phoneNumber"
              placeholder="+234..."
              value={profile.phoneNumber}
              onChange={handleChange}
            />
          </div>
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <label className="text-xs sm:text-sm font-semibold text-foreground">
            New Password
          </label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="password"
              className="pl-9 h-9 sm:h-10 text-xs sm:text-sm rounded-lg"
              name="password"
              placeholder="••••••••"
              value={profile.password}
              onChange={handleChange}
            />
          </div>
          <p className="text-[11px] sm:text-xs text-muted-foreground">
            Leave blank if you don't want to change your password
          </p>
        </div>
      </div>

      {/* ── Avatar Upload Section ── */}
      <div className="pt-2">
        <label className="text-xs sm:text-sm font-semibold text-foreground block mb-2">
          Profile Avatar
        </label>
        <div className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-muted/30 rounded-xl border border-dashed border-border">
          {avatarPreview ? (
            <div className="relative w-16 h-16 sm:w-18 sm:h-18 shrink-0 rounded-full overflow-hidden border-2 border-border shadow-xs">
              <Image
                src={avatarPreview}
                alt="Avatar preview"
                fill
                sizes="72px"
                className="object-cover"
                unoptimized
              />
            </div>
          ) : (
            <div className="w-16 h-16 shrink-0 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg border border-border">
              {profile.name?.charAt(0).toUpperCase() || "A"}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto text-center sm:text-left">
            <Button
              variant="outline"
              size="sm"
              className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm px-4 font-medium"
              onClick={() => document.getElementById("avatar-upload").click()}
            >
              <Upload className="h-4 w-4 mr-2 text-muted-foreground" />
              Upload New Image
            </Button>
            <input
              id="avatar-upload"
              type="file"
              className="hidden"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarChange}
            />
            <span className="text-xs text-muted-foreground">
              JPEG, PNG, or WEBP (Max 2MB)
            </span>
          </div>
        </div>
      </div>

      {/* ── Submit Button ── */}
      <div className="flex justify-end pt-3 border-t border-border">
        <Button
          onClick={handleUpdate}
          disabled={saving}
          className="w-full sm:w-auto h-9 sm:h-10 text-xs sm:text-sm px-6 font-semibold rounded-lg"
        >
          {saving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving Changes...
            </>
          ) : (
            "Save Changes"
          )}
        </Button>
      </div>
    </div>
  );
};

export default ProfileSettings;