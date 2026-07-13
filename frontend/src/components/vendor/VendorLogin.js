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

        // Block unapproved vendors from accessing dashboard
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
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 px-4 sm:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <Card className="shadow-lg sm:rounded-xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-center text-3xl font-extrabold text-gray-900">
              Sign In to Your Store
            </CardTitle>
            <CardDescription className="text-center text-sm text-gray-500 mt-2">
              ABUAD Marketplace Vendor Portal
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={visible ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-2.5 text-gray-500 hover:text-gray-700 focus:outline-none"
                    onClick={() => setVisible(!visible)}
                  >
                    {visible ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="rememberMe"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <Label htmlFor="rememberMe" className="text-sm text-gray-700 cursor-pointer font-normal">
                    Remember me
                  </Label>
                </div>
                <Link
                  href="/vendor/forgot-password"
                  className="text-sm text-blue-600 hover:underline font-medium"
                >
                  Forgot password?
                </Link>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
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

          <CardFooter className="flex flex-col space-y-4">
            <p className="text-sm text-center text-gray-600">
              Don&apos;t have a store yet?{" "}
              <Link href="/vendor/register" className="text-blue-600 font-medium hover:underline">
                Apply to become a vendor
              </Link>
            </p>
            <div className="text-center w-full">
              <Link href="/" className="text-sm text-gray-500 hover:text-gray-700 hover:underline">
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