import { FaGift, FaBolt } from "react-icons/fa";
import Link from "next/link";

const SurpriseDealsBanner = () => {
  return (
    <div className="w-full rounded-2xl overflow-hidden bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 p-6 md:p-10 relative shadow-xl">
      
      {/* Floating background glow */}
      <div className="absolute inset-0 opacity-20 flex items-center justify-center">
        <FaGift className="text-[200px] animate-pulse" />
      </div>

      <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
        
        {/* Left Content */}
        <div className="text-white max-w-xl">
          <div className="flex items-center gap-3 mb-3">
            <FaBolt className="text-yellow-300 text-3xl animate-bounce" />
            <h2 className="text-3xl md:text-4xl font-extrabold">
              Surprise Deals 🎉
            </h2>
          </div>

          <p className="text-white/90 text-lg mb-5">
            Unlock random discounts, hidden offers, and exclusive deals you won’t expect!
          </p>

          <Link
            href="/deals"
            className="inline-block bg-yellow-400 hover:bg-yellow-300 text-black font-bold px-6 py-3 rounded-full shadow-lg transition transform hover:scale-105"
          >
            Reveal Deals
          </Link>
        </div>

        {/* Right Visuals */}
        <div className="flex items-center gap-4">
          <div className="bg-white/20 backdrop-blur-md p-4 rounded-xl shadow-lg">
            🎁
          </div>
          <div className="bg-white/20 backdrop-blur-md p-4 rounded-xl shadow-lg">
            💸
          </div>
          <div className="bg-white/20 backdrop-blur-md p-4 rounded-xl shadow-lg">
            🔥
          </div>
        </div>

      </div>
    </div>
  );
};

export default SurpriseDealsBanner;