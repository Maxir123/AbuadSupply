import { SignIn } from "@clerk/nextjs";

const Login = () => {
  return (
    <div className="flex justify-center items-center min-h-screen">
      <SignIn routing="hash" fallbackRedirectUrl="/dashboard" />
    </div>
  );
};

export default Login;
