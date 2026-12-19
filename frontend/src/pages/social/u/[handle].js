import React from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import SocialProfileView from "@/components/social/SocialProfileView";

const PublicCreatorProfilePage = () => {
  const router = useRouter();
  const handle = typeof router.query.handle === "string" ? router.query.handle : null;

  return (
    <>
      <Head>
        <title>{handle ? `@${handle} | AbuadSupply` : "Creator Profile | AbuadSupply"}</title>
      </Head>
      <SocialProfileView targetHandle={handle} />
    </>
  );
};

export default PublicCreatorProfilePage;
