import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  BadgeCheck,
  MapPin,
  Calendar,
  Edit3,
  Plus,
  ShoppingBag,
  Grid,
  Bookmark,
  MessageSquare,
  X,
  Ban,
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import axiosInstance from "@/utils/axiosInstance";
import SocialPostCard from "./SocialPostCard";
import SocialCommentDrawer from "./SocialCommentDrawer";
import ProfileEditModal from "./ProfileEditModal";
import { toggleFollowCreator } from "@/redux/slices/socialSlice";

const SocialProfileView = ({ targetHandle = null, isOwnRoute = false }) => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.user || {});
  const currentUserId = userInfo?._id || null;

  const [profile, setProfile] = useState(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [activeTab, setActiveTab] = useState("all"); // all | media | saved
  const [posts, setPosts] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingPosts, setLoadingPosts] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [commentPost, setCommentPost] = useState(null);
  const [followModal, setFollowModal] = useState(null); // null | 'followers' | 'following'
  const [followList, setFollowList] = useState([]);
  const [loadingFollowList, setLoadingFollowList] = useState(false);

  const profileOwnerId = profile?.user?._id || profile?.user || null;
  const isOwner = Boolean(
    isOwnRoute || (currentUserId && profileOwnerId && String(currentUserId) === String(profileOwnerId))
  );

  const loadProfile = useCallback(async () => {
    if (!isOwnRoute && !targetHandle) return;
    setLoadingProfile(true);
    setNotFound(false);
    try {
      const endpoint = isOwnRoute
        ? "/api/social/profiles/me"
        : `/api/social/profiles/${encodeURIComponent(targetHandle)}`;
      const { data } = await axiosInstance.get(endpoint);
      setProfile(data.profile || null);
      setIsFollowing(Boolean(data.viewerState?.isFollowing));
      setIsBlocked(Boolean(data.viewerState?.isBlocked));
    } catch (err) {
      if (err?.response?.status === 404) setNotFound(true);
      else toast.error(err?.response?.data?.message || "Failed to load profile");
    } finally {
      setLoadingProfile(false);
    }
  }, [isOwnRoute, targetHandle]);

  const loadPosts = useCallback(
    async (tabToLoad, cursorVal = null, append = false) => {
      if (!profile?._id && !isOwnRoute) return;
      setLoadingPosts(true);
      try {
        let data;
        if (tabToLoad === "saved" && isOwner) {
          const res = await axiosInstance.get("/api/social/profiles/me/saved");
          data = { posts: res.data?.posts || [], hasMore: false, nextCursor: null };
        } else {
          const idOrHandle = profile?.handle || targetHandle;
          if (!idOrHandle) return;
          const params = new URLSearchParams();
          params.set("filter", tabToLoad === "media" ? "media" : "all");
          if (cursorVal) params.set("cursor", cursorVal);
          const res = await axiosInstance.get(`/api/social/profiles/${encodeURIComponent(idOrHandle)}/posts?${params.toString()}`);
          data = res.data;
        }
        const incoming = data?.posts || [];
        setPosts((prev) => (append ? [...prev, ...incoming] : incoming));
        setNextCursor(data?.nextCursor || null);
        setHasMore(Boolean(data?.hasMore));
      } catch {
        // fail quietly on empty tabs
      } finally {
        setLoadingPosts(false);
      }
    },
    [profile?._id, profile?.handle, targetHandle, isOwnRoute, isOwner]
  );

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (profile?._id) {
      loadPosts(activeTab, null, false);
    }
  }, [profile?._id, activeTab, loadPosts]);

  const handleFollowToggle = async () => {
    if (!currentUserId) {
      toast.info("Please sign in to follow creators");
      router.push("/user/login");
      return;
    }
    if (!profileOwnerId) return;
    try {
      const res = await dispatch(
        toggleFollowCreator({ userId: profileOwnerId, currentlyFollowing: isFollowing })
      ).unwrap();
      setIsFollowing(Boolean(res.following));
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              followersCount:
                res.followersCount !== undefined
                  ? res.followersCount
                  : Math.max(0, Number(prev.followersCount || 0) + (res.following ? 1 : -1)),
            }
          : prev
      );
    } catch (err) {
      toast.error(typeof err === "string" ? err : "Could not update follow status");
    }
  };

  const handleBlockToggle = async () => {
    if (!currentUserId || !profileOwnerId) return;
    try {
      if (isBlocked) {
        await axiosInstance.delete(`/api/social/blocks/${profileOwnerId}`);
        setIsBlocked(false);
        toast.success(`Unblocked @${profile.handle}`);
      } else {
        if (!window.confirm(`Block @${profile.handle}? Their posts will be hidden from your feed.`)) return;
        await axiosInstance.post(`/api/social/blocks/${profileOwnerId}`);
        setIsBlocked(true);
        setIsFollowing(false);
        toast.success(`Blocked @${profile.handle}`);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed");
    }
  };

  const openFollowModal = async (type) => {
    if (!profile?.handle) return;
    setFollowModal(type);
    setLoadingFollowList(true);
    setFollowList([]);
    try {
      const { data } = await axiosInstance.get(
        `/api/social/profiles/${encodeURIComponent(profile.handle)}/${type}`
      );
      setFollowList(data?.users || data?.items || data?.[type] || []);
    } catch {
      toast.error(`Failed to load ${type}`);
    } finally {
      setLoadingFollowList(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />

      <main className="flex-1 max-w-4xl w-full mx-auto px-3 sm:px-4 py-4 sm:py-6">
        {loadingProfile ? (
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden animate-pulse">
            <div className="h-36 sm:h-48 bg-gray-200" />
            <div className="p-5 space-y-3">
              <div className="w-20 h-20 rounded-full bg-gray-300 -mt-14 border-4 border-white" />
              <div className="h-5 bg-gray-200 rounded w-48" />
              <div className="h-4 bg-gray-100 rounded w-72" />
            </div>
          </div>
        ) : notFound || !profile ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center">
            <h1 className="text-xl font-bold text-gray-900">Creator profile not found</h1>
            <p className="text-sm text-gray-500 mt-1 mb-5">This handle may have changed or been removed.</p>
            <Link
              href="/social"
              className="inline-block px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
            >
              Back to Social Feed
            </Link>
          </div>
        ) : (
          <>
            {/* Profile Hero Card */}
            <section className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden mb-5">
              {/* Cover Banner */}
              <div className="h-32 sm:h-48 bg-emerald-950 relative overflow-hidden">
                {profile.coverUrl ? (
                  <img src={profile.coverUrl} alt="Cover" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-emerald-700/90 flex items-end p-4">
                    <span className="text-emerald-100/80 text-xs font-medium tracking-wide uppercase">
                      AbuadSupply Creator
                    </span>
                  </div>
                )}
              </div>

              <div className="px-4 sm:px-6 pb-5">
                <div className="flex flex-wrap items-end justify-between gap-3 -mt-10 sm:-mt-12 mb-3">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full border-4 border-white bg-emerald-100 overflow-hidden shadow-md flex items-center justify-center text-emerald-700 text-xl font-bold">
                    {profile.avatarUrl ? (
                      <img src={profile.avatarUrl} alt={profile.displayName} className="w-full h-full object-cover" />
                    ) : (
                      (profile.displayName || profile.handle || "U").slice(0, 2).toUpperCase()
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    {isOwner ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setEditOpen(true)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-300 text-xs sm:text-sm font-semibold text-gray-800 hover:bg-gray-50 cursor-pointer"
                        >
                          <Edit3 size={15} /> Edit Profile
                        </button>
                        <Link
                          href="/social/create"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-xs"
                        >
                          <Plus size={16} /> Create Post
                        </Link>
                        <Link
                          href="/user/orders"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700 text-xs sm:text-sm font-medium"
                        >
                          <ShoppingBag size={15} /> My Orders
                        </Link>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={handleFollowToggle}
                          disabled={isBlocked}
                          className={`px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                            isFollowing
                              ? "bg-gray-100 text-gray-800 hover:bg-gray-200"
                              : "bg-emerald-600 text-white hover:bg-emerald-700"
                          }`}
                        >
                          {isFollowing ? "Following" : "Follow"}
                        </button>
                        <button
                          type="button"
                          onClick={handleBlockToggle}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium text-gray-600 hover:text-red-600 hover:border-red-200 cursor-pointer"
                        >
                          <Ban size={14} /> {isBlocked ? "Unblock" : "Block"}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <h1 className="text-lg sm:text-xl font-bold text-gray-900">{profile.displayName}</h1>
                  {profile.isVerified && <BadgeCheck size={18} className="text-emerald-600" />}
                </div>
                <p className="text-sm text-gray-500">@{profile.handle}</p>

                {profile.bio && (
                  <p className="mt-2.5 text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                    {profile.bio}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-xs text-gray-500">
                  {(profile.location?.city || profile.location?.state) && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={13} />
                      {[profile.location?.city, profile.location?.state].filter(Boolean).join(", ")}
                    </span>
                  )}
                  {profile.createdAt && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={13} />
                      Joined {new Date(profile.createdAt).toLocaleDateString("en-NG", { month: "short", year: "numeric" })}
                    </span>
                  )}
                </div>

                {/* Stats */}
                <div className="flex items-center gap-5 mt-4 pt-3.5 border-t border-gray-100 text-sm">
                  <div>
                    <span className="font-bold text-gray-900">{profile.postsCount || 0}</span>{" "}
                    <span className="text-gray-500">Posts</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openFollowModal("followers")}
                    className="hover:underline cursor-pointer"
                  >
                    <span className="font-bold text-gray-900">{profile.followersCount || 0}</span>{" "}
                    <span className="text-gray-500">Followers</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openFollowModal("following")}
                    className="hover:underline cursor-pointer"
                  >
                    <span className="font-bold text-gray-900">{profile.followingCount || 0}</span>{" "}
                    <span className="text-gray-500">Following</span>
                  </button>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex border-t border-gray-200 px-2 sm:px-4 bg-white">
                <button
                  type="button"
                  onClick={() => setActiveTab("all")}
                  className={`flex items-center gap-1.5 px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                    activeTab === "all"
                      ? "border-emerald-600 text-emerald-600"
                      : "border-transparent text-gray-500 hover:text-gray-800"
                  }`}
                >
                  <MessageSquare size={15} /> Posts
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("media")}
                  className={`flex items-center gap-1.5 px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                    activeTab === "media"
                      ? "border-emerald-600 text-emerald-600"
                      : "border-transparent text-gray-500 hover:text-gray-800"
                  }`}
                >
                  <Grid size={15} /> Photos &amp; Videos
                </button>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("saved")}
                    className={`flex items-center gap-1.5 px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                      activeTab === "saved"
                        ? "border-emerald-600 text-emerald-600"
                        : "border-transparent text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    <Bookmark size={15} /> Saved
                  </button>
                )}
              </div>
            </section>

            {/* Posts List */}
            {loadingPosts && posts.length === 0 ? (
              <div className="space-y-4">
                {[1, 2].map((n) => (
                  <div key={n} className="bg-white rounded-2xl border border-gray-200 p-5 h-44 animate-pulse" />
                ))}
              </div>
            ) : posts.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center">
                <p className="text-sm font-medium text-gray-700">
                  {activeTab === "saved"
                    ? "You haven't saved any posts yet."
                    : activeTab === "media"
                    ? "No photos or videos posted yet."
                    : "No posts yet."}
                </p>
                {isOwner && activeTab === "all" && (
                  <Link
                    href="/social/create"
                    className="inline-block mt-4 px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                  >
                    Share your first post
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {posts.map((post) => (
                  <SocialPostCard
                    key={post._id}
                    post={post}
                    currentUserId={currentUserId}
                    onOpenComments={(p) => setCommentPost(p)}
                    onDeleted={(deletedId) =>
                      setPosts((prev) => prev.filter((item) => item._id !== deletedId))
                    }
                  />
                ))}

                {hasMore && nextCursor && (
                  <div className="text-center pt-2">
                    <button
                      type="button"
                      disabled={loadingPosts}
                      onClick={() => loadPosts(activeTab, nextCursor, true)}
                      className="px-6 py-2.5 rounded-xl bg-white border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                    >
                      {loadingPosts ? "Loading..." : "Load More"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <Footer />

      {editOpen && profile && (
        <ProfileEditModal
          profile={profile}
          onClose={() => setEditOpen(false)}
          onSaved={(updated) => setProfile(updated)}
        />
      )}

      {commentPost && (
        <SocialCommentDrawer
          post={commentPost}
          currentUserId={currentUserId}
          onCommentDelta={(delta) =>
            setPosts((prev) =>
              prev.map((p) =>
                p._id === commentPost._id
                  ? { ...p, commentsCount: Math.max(0, Number(p.commentsCount || 0) + delta) }
                  : p
              )
            )
          }
          onClose={() => setCommentPost(null)}
        />
      )}

      {followModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[75vh] flex flex-col shadow-xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
              <h3 className="text-sm font-bold text-gray-900 capitalize">{followModal}</h3>
              <button
                type="button"
                onClick={() => setFollowModal(null)}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {loadingFollowList ? (
                <p className="text-center text-sm text-gray-500 py-6">Loading...</p>
              ) : followList.length === 0 ? (
                <p className="text-center text-sm text-gray-500 py-6">No accounts yet.</p>
              ) : (
                followList.map((entry) => {
                  const prof = entry.profile || entry;
                  return (
                    <Link
                      key={prof._id || entry._id}
                      href={prof.handle ? `/social/u/${prof.handle}` : "#"}
                      onClick={() => setFollowModal(null)}
                      className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50"
                    >
                      <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center overflow-hidden text-xs shrink-0">
                        {prof.avatarUrl ? (
                          <img src={prof.avatarUrl} alt={prof.displayName} className="w-full h-full object-cover" />
                        ) : (
                          (prof.displayName || prof.handle || "U").slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 flex items-center gap-1 truncate">
                          {prof.displayName || "Member"}
                          {prof.isVerified && <BadgeCheck size={14} className="text-emerald-600" />}
                        </p>
                        <p className="text-xs text-gray-500 truncate">@{prof.handle || "member"}</p>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SocialProfileView;
