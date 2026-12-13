import React from "react";
import { FaTruck, FaArrowRight } from "react-icons/fa";
import Link from "next/link";

const HeaderPromo = () => {
  return (
    <div className="w-full bg-gradient-to-r from-[#FF7A18] via-[#FF3B3B] to-[#22C55E] text-white shadow-md hover:shadow-lg transition-all duration-300">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-1 sm:gap-2 px-2 sm:px-3 md:px-4 py-1 sm:py-1.5 md:py-2 text-[10px] sm:text-xs md:text-sm font-medium">

        {/* Left Section – icon + text */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <FaTruck className="text-[10px] sm:text-sm md:text-base flex-shrink-0" />
          <span className="truncate">
            <span className="font-semibold sm:font-bold">FREE delivery</span>
            <span className="hidden sm:inline"> across Nigeria</span>
          </span>
        </div>

        {/* Right Section – badge + CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          {/* Limited badge – hidden below md, now also smaller on md+ */}
          <span className="hidden md:inline bg-white text-[#FF3B3B] px-1.5 sm:px-2 py-[1px] sm:py-[2px] rounded-full text-[8px] sm:text-[10px] md:text-xs font-semibold whitespace-nowrap">
            Limited
          </span>

          {/* CTA */}
          <Link
            href="/products"
            className="flex items-center gap-1 group whitespace-nowrap"
          >
            <span className="hidden sm:inline">Shop now</span>
            <FaArrowRight className="text-[10px] sm:text-xs group-hover:translate-x-1 transition-transform duration-200" />
          </Link>
        </div>

      </div>
    </div>
  );
};

export default HeaderPromo;