"use client";

import Link from "next/link";

export default function AuthCTASection() {
  return (
    <div className="text-center py-6">
      <p className="text-gray-600 text-sm">
        Get the best deals.{" "}
        <Link href="/user/register" className="text-indigo-600 font-medium hover:underline">
          Sign up free
        </Link>
      </p>
    </div>
  );
}