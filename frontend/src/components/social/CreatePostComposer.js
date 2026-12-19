import React, { useRef, useState } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { Image as ImageIcon, Video, X, Globe, Users, Repeat2, Loader2, Upload } from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";
import { createSocialPost } from "@/redux/slices/socialSlice";

const MAX_IMAGES = 10;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const MAX_VIDEO_SECONDS = 180;

const uploadFileWithProgress = (uploadUrl, formData, onProgress) =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", uploadUrl);
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };
    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || "{}");
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(parsed);
        } else {
          reject(new Error(parsed?.error?.message || "Cloudinary upload failed"));
        }
      } catch {
        reject(new Error("Upload failed"));
      }
    };
    xhr.onerror = () => reject(new Error("Network error while uploading"));
    xhr.send(formData);
  });

const readVideoDuration = (file) =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const vid = document.createElement("video");
    vid.preload = "metadata";
    vid.onloadedmetadata = () => {
      const duration = Number(vid.duration || 0);
      URL.revokeObjectURL(url);
      resolve(duration);
    };
    vid.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    vid.src = url;
  });

const CreatePostComposer = ({ initialRepostPost = null, onCreated, compact = false }) => {
  const dispatch = useDispatch();
  const { creatingPost } = useSelector((state) => state.social || {});

  const [caption, setCaption] = useState("");
  const [visibility, setVisibility] = useState("public");
  const [mediaItems, setMediaItems] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);

  const hasVideo = mediaItems.some((m) => m.type === "video");
  const hasImages = mediaItems.some((m) => m.type === "image");

  const uploadViaSignedCloudinary = async (file, resourceType) => {
    const { data: sig } = await axiosInstance.post("/api/social/media/signature", { resourceType });
    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", sig.apiKey);
    formData.append("timestamp", String(sig.timestamp));
    formData.append("signature", sig.signature);
    formData.append("folder", sig.folder);

    const cloudRes = await uploadFileWithProgress(sig.uploadUrl, formData, setUploadProgress);
    return {
      type: resourceType,
      url: cloudRes.secure_url,
      publicId: cloudRes.public_id,
      width: cloudRes.width,
      height: cloudRes.height,
      durationSeconds: cloudRes.duration ? Math.round(cloudRes.duration) : 0,
      bytes: cloudRes.bytes,
      format: cloudRes.format,
    };
  };

  const handleImagePick = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    if (hasVideo) {
      toast.warning("Remove the video first to attach photos.");
      return;
    }
    const available = MAX_IMAGES - mediaItems.length;
    if (available <= 0) {
      toast.warning(`Maximum ${MAX_IMAGES} images per post.`);
      return;
    }
    const selected = files.slice(0, available);
    for (const f of selected) {
      if (f.size > MAX_IMAGE_BYTES) {
        toast.error(`${f.name} exceeds 10MB limit.`);
        return;
      }
    }

    setUploading(true);
    setUploadProgress(0);
    try {
      const uploaded = [];
      for (const file of selected) {
        try {
          const item = await uploadViaSignedCloudinary(file, "image");
          uploaded.push(item);
        } catch (err) {
          // Server-side fallback upload for images if direct upload fails
          const fd = new FormData();
          fd.append("images", file);
          const { data } = await axiosInstance.post("/api/social/media/upload", fd, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          if (data?.media?.[0]) uploaded.push(data.media[0]);
          else throw err;
        }
      }
      setMediaItems((prev) => [...prev, ...uploaded]);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Image upload failed");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleVideoPick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (hasImages || hasVideo) {
      toast.warning("Videos must be posted alone (up to 1 video per post).");
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      toast.error("Video exceeds 100MB maximum size.");
      return;
    }
    const duration = await readVideoDuration(file);
    if (duration > MAX_VIDEO_SECONDS) {
      toast.error("Video duration must be 3 minutes (180 seconds) or shorter.");
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    try {
      const uploaded = await uploadViaSignedCloudinary(file, "video");
      if (!uploaded.durationSeconds && duration > 0) {
        uploaded.durationSeconds = Math.round(duration);
      }
      setMediaItems([uploaded]);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Video upload failed");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleRemoveMedia = (idx) => {
    setMediaItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (uploading || creatingPost) return;
    if (!caption.trim() && mediaItems.length === 0 && !initialRepostPost) {
      toast.warning("Write something or attach photos/video to post.");
      return;
    }
    try {
      const post = await dispatch(
        createSocialPost({
          caption: caption.trim(),
          media: mediaItems,
          visibility,
          repostOf: initialRepostPost?._id || undefined,
        })
      ).unwrap();
      toast.success("Post published!");
      setCaption("");
      setMediaItems([]);
      if (onCreated) onCreated(post);
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Could not publish post");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`bg-white rounded-2xl border border-gray-200 shadow-xs ${compact ? "p-4" : "p-5 sm:p-6"}`}
    >
      <textarea
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        rows={compact ? 3 : 5}
        maxLength={2200}
        placeholder="Share an update, thought, outfit check, or discussion... Use #hashtags and @mentions"
        className="w-full resize-none border-0 text-sm sm:text-base text-gray-900 placeholder-gray-400 outline-none focus:ring-0"
      />

      {/* Character Counter */}
      <div className="flex justify-end mb-2">
        <span className="text-[11px] text-gray-400">{caption.length} / 2200</span>
      </div>

      {/* Upload Progress */}
      {uploading && (
        <div className="mb-3 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
          <div className="flex items-center justify-between text-xs font-medium text-emerald-700 mb-1.5">
            <span className="flex items-center gap-1.5">
              <Loader2 size={14} className="animate-spin" /> Uploading media...
            </span>
            <span>{uploadProgress}%</span>
          </div>
          <div className="w-full bg-emerald-100 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-emerald-600 h-full transition-all duration-200"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Media Previews */}
      {mediaItems.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-3">
          {mediaItems.map((m, idx) => (
            <div key={m.publicId || idx} className="relative rounded-xl overflow-hidden bg-gray-100 border border-gray-200 aspect-square">
              {m.type === "video" ? (
                <video src={m.url} controls playsInline preload="metadata" className="w-full h-full object-cover bg-black" />
              ) : (
                <img src={m.url} alt={`Upload ${idx + 1}`} className="w-full h-full object-cover" />
              )}
              <button
                type="button"
                onClick={() => handleRemoveMedia(idx)}
                aria-label="Remove media"
                className="absolute top-1.5 right-1.5 bg-black/70 hover:bg-black text-white p-1 rounded-full cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Repost Preview */}
      {initialRepostPost && (
        <div className="mb-3 border border-gray-200 rounded-xl p-3 bg-gray-50">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-800 mb-1">
            <Repeat2 size={13} className="text-emerald-600" />
            <span>Reposting @{initialRepostPost.authorProfile?.handle || "member"}</span>
          </div>
          <p className="text-xs text-gray-600 line-clamp-2">{initialRepostPost.caption || "Media post"}</p>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-100">
        <div className="flex items-center gap-2">
          <input
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            className="hidden"
            onChange={handleImagePick}
          />
          <button
            type="button"
            disabled={uploading || hasVideo || mediaItems.length >= MAX_IMAGES}
            onClick={() => imageInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-40 cursor-pointer"
          >
            <ImageIcon size={15} /> Photos ({hasImages ? `${mediaItems.length}/${MAX_IMAGES}` : "up to 10"})
          </button>

          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            className="hidden"
            onChange={handleVideoPick}
          />
          <button
            type="button"
            disabled={uploading || hasImages || hasVideo}
            onClick={() => videoInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-40 cursor-pointer"
          >
            <Video size={15} /> Video (3m max)
          </button>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={() => setVisibility((v) => (v === "public" ? "followers" : "public"))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
            title="Switch visibility"
          >
            {visibility === "public" ? (
              <>
                <Globe size={13} className="text-emerald-600" /> Public
              </>
            ) : (
              <>
                <Users size={13} className="text-emerald-600" /> Followers
              </>
            )}
          </button>

          <button
            type="submit"
            disabled={uploading || creatingPost || (!caption.trim() && mediaItems.length === 0 && !initialRepostPost)}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-xs disabled:opacity-50 cursor-pointer"
          >
            {creatingPost ? (
              <>
                <Loader2 size={14} className="animate-spin" /> Posting...
              </>
            ) : (
              <>
                <Upload size={14} /> Post
              </>
            )}
          </button>
        </div>
      </div>

      <p className="mt-2.5 text-[11px] text-gray-400">
        Need to sell inventory via marketplace storefront?{" "}
        <Link href="/vendor/register" className="text-emerald-600 hover:underline">
          Apply as a marketplace seller
        </Link>
        . Direct social-selling posts arrive in the next release.
      </p>
    </form>
  );
};

export default CreatePostComposer;
