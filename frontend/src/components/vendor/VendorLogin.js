import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { toast } from "react-toastify";
import Router from "next/router";
import { useDispatch } from "react-redux";

import { loginVendor } from "@/redux/slices/vendorSlice";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const VendorLogin = () => {
  const dispatch = useDispatch();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await dispatch(loginVendor({ email, password }));

      if (result.type === "vendor/loginVendor/fulfilled") {
        const vendor = result.payload.vendor;

        if (vendor?.isApproved === "pending" || vendor?.status === "pending") {
          toast.info("Your application is still under review. We'll notify you once approved.");
          setLoading(false);
          return;
        }
        if (vendor?.isApproved === "rejected" || vendor?.status === "rejected") {
          toast.error("Your vendor application was not approved. Please contact support.");
          setLoading(false);
          return;
        }

        if (rememberMe) {
          localStorage.setItem("vendorInfo", JSON.stringify(vendor));
        } else {
          sessionStorage.setItem("vendorInfo", JSON.stringify(vendor));
        }

        toast.success(result.payload.message || "Welcome back!");
        Router.push("/vendor/dashboard");
      } else {
        toast.error(result.payload || "Login failed. Check your credentials.");
      }
    } catch (error) {
      console.error("Login error:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-1 sm:p-4 md:p-8">
      <div className="w-full max-w-sm sm:max-w-md md:max-w-lg">
        <Card className="shadow-sm sm:shadow-md rounded-xl sm:rounded-2xl border-0 overflow-hidden">
          {/* ── Header ── */}
          <CardHeader className="p-3 sm:p-5 md:p-6 pb-1 sm:pb-2 md:pb-3 space-y-0.5 sm:space-y-1 md:space-y-1.5">
            <CardTitle className="text-center text-sm md:text-xs sm:text-base md:text-xl font-bold text-gray-900">
              Sign In to Your Store
            </CardTitle>
            <CardDescription className="text-center text-[8px] sm:text-xs md:text-sm text-gray-400">
              ABUAD Marketplace Vendor Portal
            </CardDescription>
          </CardHeader>

          {/* ── Form ── */}
          <CardContent className="p-3 sm:p-5 md:p-6 pt-1 sm:pt-2 md:pt-3">
            <form className="space-y-2 sm:space-y-3 md:space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-0.5 sm:space-y-1 md:space-y-1.5">
                <Label htmlFor="email" className="text-[8px] sm:text-xs md:text-sm font-medium text-gray-700">
                  Email Address
                </Label>
                <Input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="h-7 sm:h-9 md:h-10 text-[9px] sm:text-sm md:text-base px-2 sm:px-3 md:px-4 bg-gray-50/50 rounded-lg sm:rounded-xl"
                />
              </div>

              <div className="space-y-0.5 sm:space-y-1 md:space-y-1.5">
                <Label htmlFor="password" className="text-[8px] sm:text-xs md:text-sm font-medium text-gray-700">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={visible ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-7 sm:h-9 md:h-10 text-[9px] sm:text-sm md:text-base px-2 sm:px-3 md:px-4 bg-gray-50/50 rounded-lg sm:rounded-xl pr-7 sm:pr-9 md:pr-10"
                  />
                  <button
                    type="button"
                    className="absolute right-1.5 sm:right-2 md:right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                    onClick={() => setVisible(!visible)}
                  >
                    {visible ? <Eye className="h-5 md:h-4 w-5 md:w-4 sm:h-4.5 sm:w-4.5 md:h-5 md:w-5" /> : <EyeOff className="h-5 md:h-4 w-5 md:w-4 sm:h-4.5 sm:w-4.5 md:h-5 md:w-5" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5 sm:pt-1 md:pt-1.5">
                <div className="flex items-center gap-1.5 sm:gap-2 md:gap-2.5">
                  <input className="text-base"
                    type="checkbox"
                    id="rememberMe"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 sm:h-4 sm:w-4 md:h-4.5 md:w-4.5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <Label htmlFor="rememberMe" className="text-[8px] sm:text-xs md:text-sm text-gray-600 cursor-pointer font-normal">
                    Remember me
                  </Label>
                </div>
                <Link
                  href="/vendor/forgot-password"
                  className="text-[8px] sm:text-xs md:text-sm text-blue-600 hover:underline font-medium"
                >
                  Forgot password?
                </Link>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-7 sm:h-9 md:h-10 text-[9px] sm:text-sm md:text-base bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition rounded-lg sm:rounded-xl"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-1.5 sm:gap-2">
                    <svg className="animate-spin h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Signing in...
                  </span>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>
          </CardContent>

          {/* ── Footer ── */}
          <CardFooter className="p-3 sm:p-5 md:p-6 pt-0 sm:pt-1 md:pt-2 flex flex-col space-y-1 sm:space-y-1.5 md:space-y-2">
            <p className="text-center text-[8px] sm:text-xs md:text-sm text-gray-600">
              Don&apos;t have a store yet?{" "}
              <Link href="/vendor/register" className="text-blue-600 font-medium hover:underline">
                Apply to become a vendor
              </Link>
            </p>
            <div className="text-center w-full">
              <Link href="/" className="text-[8px] sm:text-xs md:text-sm text-gray-400 hover:text-gray-600 hover:underline">
                &larr; Back to Marketplace
              </Link>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default VendorLogin;