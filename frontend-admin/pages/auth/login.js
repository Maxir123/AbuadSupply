import { SignIn, useAuth } from "@clerk/nextjs";
import { useRouter } from "next/router";

const Login = () => {
  const router = useRouter();
  const { reason } = router.query;
  const { isSignedIn, signOut } = useAuth();

  // If the user is signed in but the reason is "not-admin", they are stuck in a redirect loop.
  // The backend didn't find an admin record for this Clerk account.
  if (isSignedIn && reason === "not-admin") {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen bg-gray-50 p-4">
        <div className="bg-white shadow-xl rounded-xl p-8 max-w-md w-full text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
          <p className="text-gray-700 mb-6">
            The account you are signed in with does not have administrator privileges. Admin accounts must be pre-created by the system.
          </p>
          <button
            onClick={() => signOut({ redirectUrl: '/auth/login' })}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 px-4 rounded transition-colors"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-center items-center min-h-screen">
      <SignIn routing="hash" fallbackRedirectUrl="/dashboard" />
    </div>
  );
};

export default Login;
