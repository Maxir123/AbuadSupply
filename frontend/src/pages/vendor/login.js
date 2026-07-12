import { SignIn } from "@clerk/nextjs";

const VendorLoginPage = () => {
  return (
    <div className="flex justify-center items-center min-h-screen">
      <SignIn routing="hash" fallbackRedirectUrl="/vendor/dashboard" />
    </div>
  );
};

export default VendorLoginPage;
