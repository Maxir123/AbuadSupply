import { SignUp } from "@clerk/nextjs";
import Head from "next/head";

const RegisterPage = () => {
  return (
    <>
      <Head>
        <title>Create Account</title>
        <meta name="description" content="Sign up for a new account" />
      </Head>
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 px-3 sm:px-4 py-6">
        <div className="w-full max-w-sm sm:max-w-md">
          <SignUp routing="hash" fallbackRedirectUrl="/user/profile" />
        </div>
      </div>
    </>
  );
};

export default RegisterPage;