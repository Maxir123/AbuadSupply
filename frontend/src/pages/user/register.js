import { SignUp } from "@clerk/nextjs";

const RegisterPage = () => {
  return (
    <div className="flex justify-center items-center min-h-screen">
      <SignUp routing="hash" fallbackRedirectUrl="/user/profile" />
    </div>
  );
};

export default RegisterPage;
