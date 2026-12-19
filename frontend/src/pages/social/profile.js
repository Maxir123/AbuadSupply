import React from "react";
import Head from "next/head";
import withUserAuth from "@/lib/withUserAuth";
import SocialProfileView from "@/components/social/SocialProfileView";

const MySocialProfilePage = () => {
  return (
    <>
      <Head>
        <title>My Social Profile | AbuadSupply</title>
      </Head>
      <SocialProfileView isOwnRoute />
    </>
  );
};

export default withUserAuth(MySocialProfilePage);
