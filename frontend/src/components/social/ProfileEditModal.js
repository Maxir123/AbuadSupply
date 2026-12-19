import React, { useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { X, Camera, Loader2 } from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";
import { updateMySocialProfile } from "@/redux/slices/socialSlice";

const ProfileEditModal = ({ profile, onClose, onSaved }) => {
  const dispatch = useDispatch();
  const [displayName, setDisplayName] = useState(profile?.displayName || "");
  const [handle, setHandle] = useState(profile?.handle || "");
  const [bio, setBio] = useState(profile?.bio || "");
  const [city, setCity] = useState(profile?.location?.city || "");
  const [stateName, setStateName] = useState(profile?.location?.state || "");
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatarUrl || "");
  const [coverUrl, setCoverUrl] = useState(profile?.coverUrl || "");
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState(null);

  const avatarInputRef = useRef(null);
  const coverInputRef = useRef(null);

  const handleImageUpload = async (file, fieldName) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be under 10MB");
      return;
    }
    setUploadingField(fieldName);
    try {
      const fd = new FormData();
      fd.append("images", file);
      const { data } = await axiosInstance.post("/api/social/media/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const url = data?.media?.[0]?.url;
      if (url) {
        if (fieldName === "avatar") setAvatarUrl(url);
        else setCoverUrl(url);
        toast.success("Photo uploaded");
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Image upload failed");
    } finally {
      setUploadingField(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanHandle = handle.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
    if (cleanHandle.length < 3) {
      toast.error("Handle must be at least 3 letters, numbers or underscores.");
      return;
    }
    setSaving(true);
    try {
      const updated = await dispatch(
        updateMySocialProfile({
          displayName: displayName.trim(),
          handle: cleanHandle,
          bio: bio.trim(),
          avatarUrl,
          coverUrl,
          location: { city: city.trim(), state: stateName.trim() },
        })
      ).unwrap();
      toast.success("Profile updated!");
      if (onSaved) onSaved(updated);
      onClose();
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Could not update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 sticky top-0 bg-white z-10">
          <h3 className="text-base font-bold text-gray-900">Edit Social Profile</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Cover + Avatar */}
          <div className="relative mb-10">
            <div className="h-28 rounded-xl bg-gray-100 overflow-hidden relative border border-gray-200">
              {coverUrl ? (
                <img src={coverUrl} alt="Cover" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-emerald-50 flex items-center justify-center text-xs text-emerald-700 font-medium">
                  Add cover banner
                </div>
              )}
              <input
                ref={coverInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleImageUpload(e.target.files?.[0], "cover")}
              />
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="absolute right-2.5 bottom-2.5 bg-black/65 hover:bg-black text-white px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                {uploadingField === "cover" ? <Loader2 size={12} className="animate-spin" /> : <Camera size={12} />}
                Cover
              </button>
            </div>

            <div className="absolute -bottom-8 left-4 w-16 h-16 rounded-full border-4 border-white bg-emerald-100 overflow-hidden shadow-sm">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-emerald-700 font-bold">
                  {(displayName || handle || "U").slice(0, 2).toUpperCase()}
                </div>
              )}
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleImageUpload(e.target.files?.[0], "avatar")}
              />
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                aria-label="Change avatar"
                className="absolute inset-0 bg-black/35 hover:bg-black/50 text-white flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity cursor-pointer"
              >
                {uploadingField === "avatar" ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Display Name</label>
              <input
                type="text"
                required
                maxLength={60}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Username Handle</label>
              <div className="flex items-center rounded-xl border border-gray-300 px-3 py-2 focus-within:border-emerald-600">
                <span className="text-gray-400 text-sm mr-0.5">@</span>
                <input
                  type="text"
                  required
                  maxLength={30}
                  value={handle}
                  onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
                  className="w-full text-sm outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Bio</label>
            <textarea
              rows={3}
              maxLength={300}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell people what you share on AbuadSupply..."
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">City</label>
              <input
                type="text"
                maxLength={60}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Ado-Ekiti"
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">State</label>
              <input
                type="text"
                maxLength={60}
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="e.g. Ekiti"
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || Boolean(uploadingField)}
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60 cursor-pointer"
            >
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfileEditModal;
