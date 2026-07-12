import { SignIn } from "@clerk/nextjs";

const LoginPage = () => {
  return (
    <div className="flex justify-center items-center min-h-screen">
      <SignIn routing="hash" fallbackRedirectUrl="/user/profile" />
    </div>
  );
};

export default LoginPage;
