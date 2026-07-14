import { SignIn } from "@clerk/nextjs";
import Head from "next/head";

const LoginPage = () => {
  return (
    <>
      <Head>
        <title>Sign In</title>
        <meta name="description" content="Sign in to your account" />
      </Head>
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 px-3 sm:px-4 py-6">
        <div className="w-full max-w-sm sm:max-w-md">
          <SignIn routing="hash" fallbackRedirectUrl="/user/profile" />
        </div>
      </div>
    </>
  );
};

export default LoginPage;