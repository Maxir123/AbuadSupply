import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import {
  Heart,
  MessageCircle,
  Repeat2,
  Share2,
  Bookmark,
  MoreHorizontal,
  BadgeCheck,
  Trash2,
  Flag,
  Ban,
  Link2,
  Globe,
  Users,
  ChevronLeft,
  ChevronRight,
  Play,
} from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";
import {
  toggleLikeSocialPost,
  toggleSaveSocialPost,
  shareSocialPost,
  toggleFollowCreator,
  deleteSocialPost,
} from "@/redux/slices/socialSlice";

function formatRelativeTime(dateInput) {
  if (!dateInput) return "";
  const diffSec = Math.max(1, Math.floor((Date.now() - new Date(dateInput).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d`;
  return new Date(dateInput).toLocaleDateString("en-NG", { day: "numeric", month: "short" });
}

function renderFormattedCaption(caption) {
  if (!caption) return null;
  const parts = caption.split(/(\s+)/);
  return parts.map((part, idx) => {
    if (/^#[a-zA-Z0-9_]{1,50}$/.test(part)) {
      const tag = part.slice(1).toLowerCase();
      return (
        <Link
          key={idx}
          href={`/social?hashtag=${encodeURIComponent(tag)}`}
          className="text-emerald-600 hover:underline font-medium"
        >
          {part}
        </Link>
      );
    }
    if (/^@[a-zA-Z0-9_]{3,30}$/.test(part)) {
      const handle = part.slice(1).toLowerCase();
      return (
        <Link
          key={idx}
          href={`/social/u/${encodeURIComponent(handle)}`}
          className="text-emerald-700 hover:underline font-medium"
        >
          {part}
        </Link>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const REPORT_REASONS = [
  { value: "spam", label: "Spam or misleading" },
  { value: "harassment", label: "Harassment or abuse" },
  { value: "inappropriate", label: "Inappropriate content" },
  { value: "scam", label: "Scam or fraud attempt" },
  { value: "other", label: "Other issue" },
];

const SocialPostCard = ({
  post,
  currentUserId,
  onOpenComments,
  onRepost,
  onDeleted,
  onBlockedAuthor,
}) => {
  const dispatch = useDispatch();
  const router = useRouter();

  const [menuOpen, setMenuOpen] = useState(false);
  const [mediaIdx, setMediaIdx] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("spam");
  const [reportDetails, setReportDetails] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  if (!post) return null;

  const authorId = post.author?._id || post.author;
  const profile = post.authorProfile || {};
  const isOwner = Boolean(currentUserId && authorId && String(currentUserId) === String(authorId));
  const viewerState = post.viewerState || {};
  const mediaList = Array.isArray(post.media) ? post.media : [];
  const activeMedia = mediaList[mediaIdx] || mediaList[0];

  const requireAuth = () => {
    if (!currentUserId) {
      toast.info("Please sign in to interact with posts");
      router.push("/user/login");
      return false;
    }
    return true;
  };

  const handleLike = () => {
    if (!requireAuth()) return;
    dispatch(toggleLikeSocialPost(post._id));
  };

  const handleSave = () => {
    if (!requireAuth()) return;
    dispatch(toggleSaveSocialPost(post._id))
      .unwrap()
      .then((res) => {
        if (res.saved) toast.success("Saved to your collection");
      })
      .catch(() => {});
  };

  const handleFollowToggle = () => {
    if (!requireAuth() || !authorId) return;
    dispatch(
      toggleFollowCreator({
        userId: authorId,
        currentlyFollowing: Boolean(viewerState.isFollowing),
      })
    );
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/social/post/${post._id}`;
    dispatch(shareSocialPost(post._id));
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${profile.displayName || "Creator"} on AbuadSupply`,
          text: (post.caption || "").slice(0, 120),
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Post link copied");
      }
    } catch {
      try {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Post link copied");
      } catch {
        // User dismissed share sheet
      }
    }
  };

  const handleCopyLink = async () => {
    setMenuOpen(false);
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/social/post/${post._id}`);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy link");
    }
  };

  const handleDelete = async () => {
    setMenuOpen(false);
    if (!window.confirm("Delete this post?")) return;
    try {
      await dispatch(deleteSocialPost(post._id)).unwrap();
      toast.success("Post deleted");
      if (onDeleted) onDeleted(post._id);
    } catch (err) {
      toast.error(err || "Could not delete post");
    }
  };

  const handleBlock = async () => {
    setMenuOpen(false);
    if (!requireAuth() || !authorId) return;
    if (!window.confirm(`Block @${profile.handle || "this user"}? Their posts will be hidden from your feed.`)) {
      return;
    }
    try {
      await axiosInstance.post(`/api/social/blocks/${authorId}`);
      toast.success(`Blocked @${profile.handle || "user"}`);
      if (onBlockedAuthor) onBlockedAuthor(authorId);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to block user");
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;
    setSubmittingReport(true);
    try {
      await axiosInstance.post("/api/reports", {
        targetType: "post",
        targetId: post._id,
        reason: reportReason,
        description: reportDetails.trim(),
      });
      toast.success("Report submitted. Thank you for helping keep the community safe.");
      setReportOpen(false);
      setReportDetails("");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not submit report");
    } finally {
      setSubmittingReport(false);
    }
  };

  const profileHref = profile.handle ? `/social/u/${profile.handle}` : "#";

  return (
    <article className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-4 pt-3.5 pb-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <Link href={profileHref} className="shrink-0">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center border border-gray-200">
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.displayName || "Creator"}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              ) : (
                (profile.displayName || profile.handle || "U").slice(0, 2).toUpperCase()
              )}
            </div>
          </Link>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Link href={profileHref} className="text-sm font-bold text-gray-900 hover:underline truncate">
                {profile.displayName || "Community Member"}
              </Link>
              {profile.isVerified && (
                <BadgeCheck size={15} className="text-emerald-600 shrink-0" aria-label="Verified account" />
              )}
              <span className="text-xs text-gray-500 truncate">@{profile.handle || "member"}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-gray-400">
              <Link href={`/social/post/${post._id}`} className="hover:underline">
                {formatRelativeTime(post.createdAt)}
              </Link>
              <span>·</span>
              {post.visibility === "followers" ? (
                <span className="inline-flex items-center gap-0.5 text-gray-500">
                  <Users size={11} /> Followers
                </span>
              ) : (
                <span className="inline-flex items-center gap-0.5">
                  <Globe size={11} /> Public
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 relative">
          {!isOwner && authorId && (
            <button
              type="button"
              onClick={handleFollowToggle}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                viewerState.isFollowing
                  ? "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  : "bg-emerald-600 text-white hover:bg-emerald-700"
              }`}
            >
              {viewerState.isFollowing ? "Following" : "Follow"}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Post options"
            className="p-1.5 rounded-full text-gray-500 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <MoreHorizontal size={18} />
          </button>

          {menuOpen && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-9 z-30 w-48 bg-white rounded-xl shadow-lg border border-gray-200 py-1.5 text-sm">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  <Link2 size={15} /> Copy post link
                </button>
                {isOwner ? (
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 size={15} /> Delete post
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        if (!requireAuth()) return;
                        setReportOpen(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-gray-700 hover:bg-gray-50 cursor-pointer"
                    >
                      <Flag size={15} /> Report post
                    </button>
                    <button
                      type="button"
                      onClick={handleBlock}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Ban size={15} /> Block @{profile.handle || "user"}
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Caption */}
      {post.caption && (
        <div className="px-4 pb-3 text-sm text-gray-800 whitespace-pre-wrap break-words leading-relaxed">
          {renderFormattedCaption(post.caption)}
        </div>
      )}

      {/* Media Viewer (Poster-first lazy delivery for Nigerian networks) */}
      {mediaList.length > 0 && activeMedia && (
        <div className="px-4 pb-3">
          <div className="relative rounded-xl overflow-hidden bg-black/5 border border-gray-100">
            {activeMedia.type === "video" ? (
              <div className="relative bg-black">
                <video
                  src={activeMedia.url}
                  poster={activeMedia.posterUrl || undefined}
                  controls
                  playsInline
                  preload="none"
                  className="w-full max-h-[520px] object-contain mx-auto"
                />
                {activeMedia.durationSeconds > 0 && (
                  <span className="pointer-events-none absolute top-2.5 right-2.5 bg-black/70 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Play size={10} fill="currentColor" />
                    {Math.floor(activeMedia.durationSeconds / 60)}:
                    {String(Math.round(activeMedia.durationSeconds % 60)).padStart(2, "0")}
                  </span>
                )}
              </div>
            ) : (
              <img
                src={activeMedia.url}
                alt={post.caption ? post.caption.slice(0, 60) : "Social post media"}
                loading="lazy"
                className="w-full max-h-[520px] object-cover mx-auto bg-gray-100"
              />
            )}

            {mediaList.length > 1 && (
              <>
                <span className="absolute top-2.5 right-2.5 bg-black/70 text-white text-xs font-medium px-2.5 py-0.5 rounded-full">
                  {mediaIdx + 1} / {mediaList.length}
                </span>
                {mediaIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => setMediaIdx((i) => Math.max(0, i - 1))}
                    aria-label="Previous image"
                    className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/55 hover:bg-black/75 text-white p-1.5 rounded-full cursor-pointer"
                  >
                    <ChevronLeft size={18} />
                  </button>
                )}
                {mediaIdx < mediaList.length - 1 && (
                  <button
                    type="button"
                    onClick={() => setMediaIdx((i) => Math.min(mediaList.length - 1, i + 1))}
                    aria-label="Next image"
                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/55 hover:bg-black/75 text-white p-1.5 rounded-full cursor-pointer"
                  >
                    <ChevronRight size={18} />
                  </button>
                )}
                <div className="flex justify-center gap-1.5 py-2 bg-white">
                  {mediaList.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setMediaIdx(i)}
                      aria-label={`Slide ${i + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        i === mediaIdx ? "w-5 bg-emerald-600" : "w-1.5 bg-gray-300"
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Embedded Repost Quote */}
      {post.repostOf && typeof post.repostOf === "object" && (
        <div className="px-4 pb-3">
          <Link
            href={`/social/post/${post.repostOf._id}`}
            className="block border border-gray-200 rounded-xl p-3 bg-gray-50/70 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center gap-1.5 mb-1">
              <Repeat2 size={13} className="text-emerald-600" />
              <span className="text-xs font-semibold text-gray-900">
                {post.repostOf.authorProfile?.displayName || "Member"}
              </span>
              <span className="text-xs text-gray-500">
                @{post.repostOf.authorProfile?.handle || "member"}
              </span>
            </div>
            {post.repostOf.caption && (
              <p className="text-xs text-gray-700 line-clamp-3">{post.repostOf.caption}</p>
            )}
          </Link>
        </div>
      )}

      {/* Action Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 border-t border-gray-100 text-gray-600">
        <div className="flex items-center gap-4 sm:gap-6">
          <button
            type="button"
            onClick={handleLike}
            className={`flex items-center gap-1.5 text-xs font-medium py-1 px-1.5 rounded-lg transition-colors cursor-pointer ${
              viewerState.liked ? "text-red-600" : "hover:text-red-600 hover:bg-red-50"
            }`}
            aria-label="Like post"
          >
            <Heart size={18} fill={viewerState.liked ? "currentColor" : "none"} />
            <span>{post.likesCount || 0}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenComments && onOpenComments(post)}
            className="flex items-center gap-1.5 text-xs font-medium py-1 px-1.5 rounded-lg hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
            aria-label="Comments"
          >
            <MessageCircle size={18} />
            <span>{post.commentsCount || 0}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!requireAuth()) return;
              if (onRepost) {
                onRepost(post);
              } else {
                router.push(`/social/create?repost=${post._id}`);
              }
            }}
            className="flex items-center gap-1.5 text-xs font-medium py-1 px-1.5 rounded-lg hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
            aria-label="Repost"
          >
            <Repeat2 size={18} />
            <span>{post.repostsCount || 0}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1.5 text-xs font-medium py-1 px-1.5 rounded-lg hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
            aria-label="Share post"
          >
            <Share2 size={17} />
            <span>{post.sharesCount || 0}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            viewerState.saved ? "text-emerald-600 bg-emerald-50" : "hover:text-emerald-600 hover:bg-emerald-50"
          }`}
          aria-label="Save post"
        >
          <Bookmark size={18} fill={viewerState.saved ? "currentColor" : "none"} />
        </button>
      </div>

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl">
            <h3 className="text-base font-bold text-gray-900 mb-1">Report Post</h3>
            <p className="text-xs text-gray-500 mb-4">Tell us what is wrong with this post.</p>
            <form onSubmit={handleSubmitReport} className="space-y-3">
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Additional context (optional)..."
                maxLength={500}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReport}
                  className="px-4 py-2 text-sm font-semibold bg-red-600 hover:bg-red-700 text-white rounded-xl disabled:opacity-60 cursor-pointer"
                >
                  {submittingReport ? "Submitting..." : "Submit Report"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </article>
  );
};

export default SocialPostCard;
