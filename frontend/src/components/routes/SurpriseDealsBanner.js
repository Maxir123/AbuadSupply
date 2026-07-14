import { FaGift, FaBolt } from "react-icons/fa";
import Link from "next/link";

const SurpriseDealsBanner = () => {
  return (
    <div className="relative w-full overflow-hidden rounded-lg bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 px-3 py-2 shadow-md">

      {/* Subtle background glow (kept but scaled down) */}
      <div className="absolute inset-0 flex items-center justify-center opacity-10">
        <FaGift className="text-[60px] md:text-[120px] animate-pulse" />
      </div>

      <div className="relative z-10 flex flex-row items-center justify-between gap-2">

        {/* Left Content - minimized */}
        <div className="flex-1 text-white">
          <div className="flex items-center gap-1.5">
            <FaBolt className="text-sm text-yellow-300 animate-bounce md:text-xl" />
            <h2 className="text-sm font-extrabold leading-tight md:text-2xl">
              Surprise Deals 🎉
            </h2>
          </div>

          <p className="text-[10px] text-white/80 md:text-sm">
            Unlock hidden discounts
          </p>

          <Link
            href="/deals"
            className="mt-1 inline-block rounded-full bg-yellow-400 px-3 py-1 text-[10px] font-bold text-black shadow transition hover:scale-105 hover:bg-yellow-300 md:px-5 md:py-1.5 md:text-sm"
          >
            Reveal
          </Link>
        </div>

        {/* Right Visuals - minimized icons */}
        <div className="flex gap-1.5 md:gap-3">
          <div className="rounded-md bg-white/20 p-1.5 backdrop-blur-sm shadow md:rounded-lg md:p-2.5">
            <span className="text-sm md:text-2xl">🎁</span>
          </div>
          <div className="rounded-md bg-white/20 p-1.5 backdrop-blur-sm shadow md:rounded-lg md:p-2.5">
            <span className="text-sm md:text-2xl">💸</span>
          </div>
          <div className="hidden sm:block rounded-md bg-white/20 p-1.5 backdrop-blur-sm shadow md:rounded-lg md:p-2.5">
            <span className="text-sm md:text-2xl">🔥</span>
          </div>
        </div>

      </div>
    </div>
  );
};

export default SurpriseDealsBanner;