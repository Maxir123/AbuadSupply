import React, { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { ArrowLeft } from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import withUserAuth from "@/lib/withUserAuth";
import axiosInstance from "@/utils/axiosInstance";
import CreatePostComposer from "@/components/social/CreatePostComposer";

const CreateSocialPostPage = () => {
  const router = useRouter();
  const repostId = typeof router.query.repost === "string" ? router.query.repost : null;
  const [repostTarget, setRepostTarget] = useState(null);

  useEffect(() => {
    if (!repostId) {
      setRepostTarget(null);
      return;
    }
    let active = true;
    axiosInstance
      .get(`/api/social/posts/${repostId}`)
      .then(({ data }) => {
        if (active && data?.post) setRepostTarget(data.post);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [repostId]);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Head>
        <title>Create Post | Social | AbuadSupply</title>
      </Head>

      <Header />

      <main className="flex-1 max-w-2xl w-full mx-auto px-3 sm:px-4 py-5 sm:py-8">
        <div className="flex items-center justify-between mb-4">
          <Link
            href="/social"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-emerald-600"
          >
            <ArrowLeft size={16} /> Back to Feed
          </Link>
          <h1 className="text-base sm:text-lg font-bold text-gray-900">Create Post</h1>
        </div>

        <CreatePostComposer
          initialRepostPost={repostTarget}
          onCreated={(createdPost) => {
            if (createdPost?._id) {
              router.push("/social");
            }
          }}
        />
      </main>

      <Footer />
    </div>
  );
};

export default withUserAuth(CreateSocialPostPage);
