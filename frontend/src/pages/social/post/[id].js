import React, { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useSelector } from "react-redux";
import { ArrowLeft } from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import axiosInstance from "@/utils/axiosInstance";
import SocialPostCard from "@/components/social/SocialPostCard";
import SocialCommentDrawer from "@/components/social/SocialCommentDrawer";

const SocialPostPermalinkPage = () => {
  const router = useRouter();
  const { userInfo } = useSelector((state) => state.user || {});
  const currentUserId = userInfo?._id || null;

  const postId = typeof router.query.id === "string" ? router.query.id : null;
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [commentDrawerOpen, setCommentDrawerOpen] = useState(false);

  useEffect(() => {
    if (!postId) return;
    let active = true;
    setLoading(true);
    setNotFound(false);
    axiosInstance
      .get(`/api/social/posts/${encodeURIComponent(postId)}`)
      .then(({ data }) => {
        if (active) setPost(data?.post || null);
      })
      .catch((err) => {
        if (active && (err?.response?.status === 404 || err?.response?.status === 403)) {
          setNotFound(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [postId]);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Head>
        <title>
          {post?.authorProfile?.displayName
            ? `${post.authorProfile.displayName} on AbuadSupply`
            : "Post | AbuadSupply"}
        </title>
      </Head>

      <Header />

      <main className="flex-1 max-w-2xl w-full mx-auto px-3 sm:px-4 py-5 sm:py-8">
        <div className="mb-4">
          <Link
            href="/social"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-emerald-600"
          >
            <ArrowLeft size={16} /> Back to Social Feed
          </Link>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-6 h-56 animate-pulse" />
        ) : notFound || !post ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center">
            <h1 className="text-lg font-bold text-gray-900">Post unavailable</h1>
            <p className="text-sm text-gray-500 mt-1 mb-5">
              This post may have been deleted or set to private.
            </p>
            <Link
              href="/social"
              className="inline-block px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
            >
              Browse Feed
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <SocialPostCard
              post={post}
              currentUserId={currentUserId}
              onOpenComments={() => setCommentDrawerOpen(true)}
              onDeleted={() => router.push("/social")}
            />

            <button
              type="button"
              onClick={() => setCommentDrawerOpen(true)}
              className="w-full py-3 rounded-2xl bg-white border border-gray-200 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer shadow-xs"
            >
              View &amp; Add Comments ({post.commentsCount || 0})
            </button>
          </div>
        )}
      </main>

      <Footer />

      {commentDrawerOpen && post && (
        <SocialCommentDrawer
          post={post}
          currentUserId={currentUserId}
          onCommentDelta={(delta) =>
            setPost((prev) =>
              prev ? { ...prev, commentsCount: Math.max(0, Number(prev.commentsCount || 0) + delta) } : prev
            )
          }
          onClose={() => setCommentDrawerOpen(false)}
        />
      )}
    </div>
  );
};

export default SocialPostPermalinkPage;
