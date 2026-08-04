import { useEffect } from "react";
import { useRouter } from "next/router";
import { useSelector } from "react-redux";

const Checkout = () => {
  const router = useRouter();
  const { userInfo } = useSelector((state) => state.user);

  useEffect(() => {
    if (userInfo) {
      router.replace("/checkout/shipping-address");
    } else {
      router.replace("/user/login");
    }
  }, [userInfo, router]);

  // Minimal loading indicator while redirecting
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="flex flex-col items-center gap-2">
        <div className="w-6 h-6 sm:w-8 sm:h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm md:text-xs sm:text-sm text-gray-500">Redirecting...</p>
      </div>
    </div>
  );
};

export default Checkout;