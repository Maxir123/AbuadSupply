"use client";

import { useRouter } from "next/navigation";

export default function AuthCTASection() {
  const router = useRouter();

  return (
    <div className="text-center py-6">
      <p className="text-gray-600 text-sm">
        Get the best deals. <button onClick={() => router.push("/user/register")} className="text-indigo-600 font-medium hover:underline">Sign up free</button>
      </p>
    </div>
  );
}