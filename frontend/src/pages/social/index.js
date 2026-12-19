import React, { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  Flame,
  Users,
  Plus,
  Hash,
  UserPlus,
  BadgeCheck,
  Sparkles,
  ShoppingBag,
  X,
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SocialPostCard from "@/components/social/SocialPostCard";
import SocialCommentDrawer from "@/components/social/SocialCommentDrawer";
import {
  fetchSocialFeed,
  fetchDiscoveryWidgets,
  fetchMySocialProfile,
  toggleFollowCreator,
} from "@/redux/slices/socialSlice";

const SocialFeedPage = () => {
  const router = useRouter();
  const dispatch = useDispatch();

  const { userInfo } = useSelector((state) => state.user || {});
  const { forYou, following, hashtagFeed, discovery, myProfile } = useSelector(
    (state) => state.social || {}
  );
  const currentUserId = userInfo?._id || null;

  const queryHashtag = typeof router.query.hashtag === "string" ? router.query.hashtag : "";
  const [activeTab, setActiveTab] = useState("for_you"); // for_you | following
  const [commentPost, setCommentPost] = useState(null);

  const effectiveMode = queryHashtag ? "hashtag" : activeTab;
  const activeBucket =
    effectiveMode === "hashtag"
      ? hashtagFeed
      : effectiveMode === "following"
      ? following
      : forYou;

  useEffect(() => {
    dispatch(fetchDiscoveryWidgets());
  }, [dispatch]);

  useEffect(() => {
    if (currentUserId && !myProfile) {
      dispatch(fetchMySocialProfile());
    }
  }, [currentUserId, myProfile, dispatch]);

  useEffect(() => {
    if (!router.isReady) return;
    if (queryHashtag) {
      dispatch(fetchSocialFeed({ tab: "hashtag", hashtag: queryHashtag }));
    } else {
      dispatch(fetchSocialFeed({ tab: activeTab }));
    }
  }, [router.isReady, queryHashtag, activeTab, dispatch]);

  const handleLoadMore = () => {
    if (!activeBucket?.nextCursor || activeBucket?.loadingMore) return;
    dispatch(
      fetchSocialFeed({
        tab: effectiveMode === "hashtag" ? "hashtag" : activeTab,
        hashtag: queryHashtag,
        cursor: activeBucket.nextCursor,
        append: true,
      })
    );
  };

  const handleSidebarFollow = (creator) => {
    if (!currentUserId) {
      toast.info("Sign in to follow creators");
      router.push("/user/login");
      return;
    }
    const userId = creator.user?._id || creator.user;
    if (!userId) return;
    dispatch(
      toggleFollowCreator({
        userId,
        currentlyFollowing: Boolean(creator.isFollowing),
      })
    );
  };

  const clearHashtagFilter = () => {
    router.push("/social", undefined, { shallow: true });
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Head>
        <title>
          {queryHashtag ? `#${queryHashtag} | Social | AbuadSupply` : "Social Community | AbuadSupply"}
        </title>
      </Head>

      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Desktop Column */}
          <aside className="hidden lg:block lg:col-span-3 space-y-4 sticky top-24">
            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
              <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm mb-1">
                <Sparkles size={16} />
                <span>Join the Community</span>
              </div>
              <p className="text-xs text-gray-500 mb-3.5">
                Discover trending updates, share photos &amp; videos, and connect with creators across Nigeria.
              </p>

              {myProfile ? (
                <Link
                  href="/social/profile"
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 mb-3 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full overflow-hidden bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-xs shrink-0">
                    {myProfile.avatarUrl ? (
                      <img src={myProfile.avatarUrl} alt={myProfile.displayName} className="w-full h-full object-cover" />
                    ) : (
                      (myProfile.displayName || "ME").slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-900 truncate">{myProfile.displayName}</p>
                    <p className="text-xs text-gray-500 truncate">@{myProfile.handle}</p>
                  </div>
                </Link>
              ) : (
                <Link
                  href="/user/login"
                  className="block w-full text-center py-2 rounded-xl border border-emerald-600 text-emerald-600 text-xs font-semibold hover:bg-emerald-50 mb-3"
                >
                  Sign In to Join
                </Link>
              )}

              <Link
                href="/social/create"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-xs transition-colors"
              >
                <Plus size={16} /> Create Post
              </Link>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs space-y-2">
              <Link
                href="/products"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
              >
                <ShoppingBag size={16} /> Browse Marketplace
              </Link>
              {currentUserId && (
                <Link
                  href="/social/profile"
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                >
                  <Users size={16} /> My Social Profile
                </Link>
              )}
            </div>
          </aside>

          {/* Center Feed Column */}
          <section className="lg:col-span-6 space-y-4">
            {/* Sticky Mobile / Desktop Feed Switcher */}
            <div className="bg-white rounded-2xl border border-gray-200 p-1.5 flex items-center justify-between gap-2 shadow-xs">
              <div className="flex flex-1 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (queryHashtag) clearHashtagFilter();
                    setActiveTab("for_you");
                  }}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    !queryHashtag && activeTab === "for_you"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  <Flame size={15} /> For You
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (queryHashtag) clearHashtagFilter();
                    setActiveTab("following");
                  }}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    !queryHashtag && activeTab === "following"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  <Users size={15} /> Following
                </button>
              </div>

              <Link
                href="/social/create"
                className="hidden sm:inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shrink-0"
              >
                <Plus size={14} /> Post
              </Link>
            </div>

            {/* Hashtag Active Pill */}
            {queryHashtag && (
              <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 px-4 py-2.5 rounded-2xl">
                <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-800">
                  <Hash size={16} />
                  <span>{queryHashtag}</span>
                </div>
                <button
                  type="button"
                  onClick={clearHashtagFilter}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  <X size={14} /> Clear filter
                </button>
              </div>
            )}

            {/* Feed Cards */}
            {activeBucket?.loading && activeBucket.items.length === 0 ? (
              <div className="space-y-4">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3 animate-pulse">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gray-200" />
                      <div className="space-y-1.5 flex-1">
                        <div className="h-3.5 bg-gray-200 rounded w-36" />
                        <div className="h-3 bg-gray-100 rounded w-24" />
                      </div>
                    </div>
                    <div className="h-4 bg-gray-100 rounded w-3/4" />
                    <div className="h-56 bg-gray-200 rounded-xl" />
                  </div>
                ))}
              </div>
            ) : activeBucket?.error && activeBucket.items.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center">
                <p className="text-sm text-red-600 font-medium mb-3">{activeBucket.error}</p>
                <button
                  type="button"
                  onClick={() => dispatch(fetchSocialFeed({ tab: effectiveMode, hashtag: queryHashtag }))}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Try Again
                </button>
              </div>
            ) : activeBucket?.items?.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center">
                {effectiveMode === "following" ? (
                  <>
                    <Users size={36} className="mx-auto text-emerald-600 mb-3" />
                    <h2 className="text-base font-bold text-gray-900">Your Following feed is quiet</h2>
                    <p className="text-xs sm:text-sm text-gray-500 mt-1 mb-4">
                      {currentUserId
                        ? "Follow creators from For You or Recommended Creators to see their posts here."
                        : "Sign in and follow creators to customize this feed."}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab("for_you")}
                      className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-700 cursor-pointer"
                    >
                      Explore For You
                    </button>
                  </>
                ) : (
                  <>
                    <Sparkles size={36} className="mx-auto text-emerald-600 mb-3" />
                    <h2 className="text-base font-bold text-gray-900">No posts yet</h2>
                    <p className="text-xs sm:text-sm text-gray-500 mt-1 mb-4">
                      Be the first to share an update, photo, or video with the AbuadSupply community.
                    </p>
                    <Link
                      href="/social/create"
                      className="inline-block px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-700"
                    >
                      Create First Post
                    </Link>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {activeBucket.items.map((post) => (
                  <SocialPostCard
                    key={post._id}
                    post={post}
                    currentUserId={currentUserId}
                    onOpenComments={(p) => setCommentPost(p)}
                    onBlockedAuthor={() =>
                      dispatch(fetchSocialFeed({ tab: effectiveMode, hashtag: queryHashtag }))
                    }
                  />
                ))}

                {activeBucket.hasMore && activeBucket.nextCursor && (
                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={handleLoadMore}
                      disabled={activeBucket.loadingMore}
                      className="px-6 py-2.5 rounded-xl bg-white border border-gray-300 text-xs sm:text-sm font-semibold text-gray-800 hover:bg-gray-50 shadow-xs cursor-pointer disabled:opacity-50"
                    >
                      {activeBucket.loadingMore ? "Loading more..." : "Load More Posts"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Right Discovery Column */}
          <aside className="lg:col-span-3 space-y-4 sticky top-24">
            {/* Trending Hashtags */}
            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-1.5 mb-3">
                <Hash size={15} className="text-emerald-600" />
                <span>Trending</span>
              </h2>
              {discovery?.trendingHashtags?.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {discovery.trendingHashtags.map((item) => (
                    <Link
                      key={item.tag}
                      href={`/social?hashtag=${encodeURIComponent(item.tag)}`}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                        queryHashtag === item.tag
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-gray-50 text-gray-700 border-gray-200 hover:border-emerald-300 hover:text-emerald-700"
                      }`}
                    >
                      #{item.tag} <span className="opacity-65">({item.postsCount})</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-400">Trending hashtags will appear as members post.</p>
              )}
            </div>

            {/* Recommended Creators */}
            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-1.5 mb-3">
                <UserPlus size={15} className="text-emerald-600" />
                <span>Creators to Follow</span>
              </h2>
              {discovery?.recommendedCreators?.length > 0 ? (
                <div className="space-y-3">
                  {discovery.recommendedCreators.map((creator) => {
                    const creatorUserId = creator.user?._id || creator.user;
                    const isSelf = currentUserId && String(creatorUserId) === String(currentUserId);
                    return (
                      <div key={creator._id} className="flex items-center justify-between gap-2.5">
                        <Link
                          href={`/social/u/${creator.handle}`}
                          className="flex items-center gap-2.5 min-w-0 flex-1"
                        >
                          <div className="w-9 h-9 rounded-full overflow-hidden bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-xs shrink-0">
                            {creator.avatarUrl ? (
                              <img src={creator.avatarUrl} alt={creator.displayName} className="w-full h-full object-cover" />
                            ) : (
                              (creator.displayName || creator.handle || "U").slice(0, 2).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-gray-900 flex items-center gap-1 truncate">
                              {creator.displayName}
                              {creator.isVerified && <BadgeCheck size={12} className="text-emerald-600 shrink-0" />}
                            </p>
                            <p className="text-[11px] text-gray-500 truncate">@{creator.handle}</p>
                          </div>
                        </Link>

                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => handleSidebarFollow(creator)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 cursor-pointer ${
                              creator.isFollowing
                                ? "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                : "bg-emerald-600 text-white hover:bg-emerald-700"
                            }`}
                          >
                            {creator.isFollowing ? "Following" : "Follow"}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-gray-400">More creator recommendations coming soon.</p>
              )}
            </div>
          </aside>
        </div>
      </main>

      <Footer />

      {commentPost && (
        <SocialCommentDrawer
          post={commentPost}
          currentUserId={currentUserId}
          onClose={() => setCommentPost(null)}
        />
      )}
    </div>
  );
};

export default SocialFeedPage;
