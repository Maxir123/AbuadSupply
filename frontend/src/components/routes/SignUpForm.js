"use client";

import Link from "next/link";

export default function AuthCTASection() {
  return (
    <div className="text-center py-2 sm:py-4">
      <p className="text-gray-600 text-[11px] sm:text-xs leading-none">
        Get the best deals.{" "}
        <Link href="/user/register" className="text-indigo-600 font-semibold hover:underline ml-0.5">
          Sign up free
        </Link>
      </p>
    </div>
  );
}