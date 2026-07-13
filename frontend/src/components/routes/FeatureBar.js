import React from "react";
import Link from "next/link";

const FEATURES = [
  {
    id: 1,
    emoji: "🔍",
    bg: "from-purple-50 to-indigo-100",
    border: "border-purple-200",
    iconBg: "from-purple-100 to-indigo-200",
    title: "Niche Intelligence",
    description: "Explore trending products",
    href: "/categories",
  },
  {
    id: 2,
    emoji: "💼",
    bg: "from-amber-50 to-orange-100",
    border: "border-amber-200",
    iconBg: "from-amber-100 to-orange-200",
    title: "Apply for Job",
    description: "View open positions",
    href: "/careers",
  },
  {
    id: 3,
    emoji: "🤑",
    bg: "from-green-50 to-emerald-100",
    border: "border-green-200",
    iconBg: "from-green-100 to-emerald-200",
    title: "How to Sell",
    description: "Become a vendor today",
    href: "/vendor",
  },
  {
    id: 4,
    emoji: "🛒",
    bg: "from-blue-50 to-sky-100",
    border: "border-blue-200",
    iconBg: "from-blue-100 to-sky-200",
    title: "How to Buy",
    description: "Shop with confidence",
    href: "/buy",
  },
];

const FeatureBar = () => {
  return (
    <div className="max-w-7xl mx-auto px-2 pt-1 pb-1">
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 md:gap-4">
        {FEATURES.map((feature, idx) => (
          <Link
            href={feature.href}
            key={feature.id}
            className={`bg-gradient-to-br ${feature.bg} border ${feature.border} backdrop-blur-sm p-2 rounded-xl shadow-md hover:shadow-xl transition-all duration-300 hover:scale-105 flex flex-col items-center text-center group cursor-pointer no-underline`}
            style={{ animationDelay: `${idx * 0.05}s` }}
          >
            {/* Icon */}
            <div
              className={`relative mx-auto mb-1 h-10 w-10 sm:h-14 sm:w-14 md:h-16 md:w-16 flex items-center justify-center text-2xl sm:text-3xl md:text-4xl bg-gradient-to-br ${feature.iconBg} rounded-full transition-transform duration-300 group-hover:scale-110`}
            >
              {feature.emoji}
            </div>

            <p className="text-gray-800 font-bold text-[10px] sm:text-xs md:text-sm mt-0.5">
              {feature.title}
            </p>
            <p className="text-gray-500 text-[9px] sm:text-[11px] md:text-xs">
              {feature.description}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default FeatureBar;