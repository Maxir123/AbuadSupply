import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { Menu, Search, ShoppingCart, ChevronRight, Briefcase, Store, MessageCircle, Heart, Shirt, Laptop, Lamp } from "lucide-react";
import { useSelector } from "react-redux";
import Image from "next/image";

const INK = "#12213A";
const INK_LIGHT = "#1B3358";
const CORAL = "#E8432C";
const GOLD = "#F5A623";
const MINT = "#2FA98C";
const PAPER = "#EFF1EF";
const CARD_IMG_BG = "#E9E7E1";

export default function MobileHome({ products = [], categories = [] }) {
  const [activeCategory, setActiveCategory] = useState("All");
  const [wishlisted, setWishlisted] = useState({});
  const { cartItems } = useSelector((state) => state.cart);
  const router = useRouter();

  // Extract top categories from the real data or use fallbacks
  const topCategories = ["All"];
  if (categories && categories.length > 0) {
    topCategories.push(...categories.slice(0, 5).map(c => c.name));
  } else {
    topCategories.push("Today's Deals", "Campus Service", "Electronics", "Fashion", "Hostel Essentials");
  }

  // Get a few products for Trending
  const trendingProducts = products.slice(0, 2);

  const toggleWishlist = (id) => {
    setWishlisted(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const cartCount = cartItems?.length || 0;

  return (
    <div className="w-full relative min-h-screen pb-20" style={{ backgroundColor: PAPER, fontFamily: "'Inter', sans-serif" }}>
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@600;700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&display=swap');
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      {/* Header */}
      <div className="px-5 pt-5 pb-4 flex items-center justify-between" style={{ backgroundColor: INK }}>
        <button onClick={() => window.dispatchEvent(new Event('open-mobile-sidebar'))} className="cursor-pointer">
          <Menu className="w-5 h-5" style={{ color: "rgba(255,255,255,0.8)" }} strokeWidth={2} />
        </button>
        <div className="flex items-center gap-1.5 cursor-pointer" onClick={() => router.push("/")}>
          <span style={{ fontSize: 17 }}>😈</span>
          <span className="font-bold tracking-tight" style={{ fontFamily: "'Sora', sans-serif", color: "#fff", fontSize: 17 }}>Abuad Supply</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/products">
            <Search className="w-5 h-5" style={{ color: "rgba(255,255,255,0.8)" }} strokeWidth={2} />
          </Link>
          <button className="relative cursor-pointer" onClick={() => window.dispatchEvent(new Event('open-mobile-cart'))}>
            <ShoppingCart className="w-5 h-5" style={{ color: "rgba(255,255,255,0.8)" }} strokeWidth={2} />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 rounded-full flex items-center justify-center font-bold" style={{ backgroundColor: CORAL, color: "#fff", fontSize: 9, width: 14, height: 14 }}>
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Search bar */}
      <div className="px-5 pt-4 pb-3" style={{ backgroundColor: INK }}>
        <Link href="/products">
          <div className="rounded-xl px-3.5 py-2.5 flex items-center gap-2 cursor-pointer" style={{ backgroundColor: "rgba(255,255,255,0.95)" }}>
            <Search className="w-4 h-4" style={{ color: "#94a3b8" }} strokeWidth={2} />
            <span style={{ fontSize: 13, color: "#94a3b8" }}>Search products, brands and categories</span>
          </div>
        </Link>
      </div>

      {/* Category chips with fade mask */}
      <div className="relative pt-4 pb-1" style={{ backgroundColor: PAPER }}>
        <div
          className="flex gap-2 overflow-x-auto no-scrollbar px-5 pb-1"
          style={{ WebkitMaskImage: "linear-gradient(to right, black 88%, transparent 100%)", maskImage: "linear-gradient(to right, black 88%, transparent 100%)" }}
        >
          {topCategories.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => {
                  setActiveCategory(cat);
                  if (cat !== "All" && cat !== "Today's Deals" && cat !== "Campus Service") {
                    router.push(`/category/${cat.replace(/\s+/g, '-')}`);
                  } else if (cat === "All") {
                    router.push(`/products`);
                  }
                }}
                className="shrink-0 px-3.5 py-1.5 rounded-full font-semibold whitespace-nowrap"
                style={{
                  fontSize: 12.5,
                  backgroundColor: active ? MINT : "#fff",
                  color: active ? "#fff" : `${INK}b3`,
                  border: active ? "none" : "1px solid rgba(0,0,0,0.06)",
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Hero — icon collage tied to real categories */}
      <div className="mx-5 mt-3 rounded-2xl p-5 relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${INK}, ${INK_LIGHT})` }}>
        <span className="font-semibold tracking-widest" style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: GOLD }}>CAMPUS SUPERSTORE</span>
        <h2 className="font-bold mt-1.5" style={{ fontFamily: "'Sora', sans-serif", color: "#fff", fontSize: 20, lineHeight: 1.25, maxWidth: 180 }}>
          Everything for hostel life, sorted.
        </h2>
        <p className="mt-1.5" style={{ color: "rgba(255,255,255,0.6)", fontSize: 12, maxWidth: 190, lineHeight: 1.4 }}>
          Fashion, tech and everyday essentials — sold by students, for students.
        </p>
        <Link href="/products">
          <button className="mt-3.5 rounded-lg flex items-center gap-1 font-bold px-4 py-2 cursor-pointer" style={{ backgroundColor: GOLD, color: INK, fontSize: 12.5 }}>
            Browse all <ChevronRight className="w-3.5 h-3.5" strokeWidth={3} />
          </button>
        </Link>

        <div className="absolute right-4 top-4 grid grid-cols-2 gap-1.5">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: "rgba(255,255,255,0.1)" }}>
            <Shirt className="w-4 h-4" style={{ color: "#fff" }} strokeWidth={1.5} />
          </div>
          <div className="w-9 h-9 rounded-lg flex items-center justify-center translate-y-2" style={{ backgroundColor: "rgba(255,255,255,0.1)" }}>
            <Laptop className="w-4 h-4" style={{ color: "#fff" }} strokeWidth={1.5} />
          </div>
          <div className="w-9 h-9 rounded-lg flex items-center justify-center col-span-2 mx-auto" style={{ backgroundColor: "rgba(255,255,255,0.1)" }}>
            <Lamp className="w-4 h-4" style={{ color: "#fff" }} strokeWidth={1.5} />
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="px-5 mt-4 grid grid-cols-3 gap-2.5">
        {[
          { icon: Store, label: "Find vendors", bg: "#EDE7F6", fg: "#6B4EA1", href: "/sellers" },
          { icon: Briefcase, label: "Apply for a job", bg: "#FDECD8", fg: "#B9701F", href: "/careers" },
          { icon: MessageCircle, label: "Start selling", bg: "#E1F3EE", fg: "#237A63", href: "/vendor/login" },
        ].map(({ icon: Icon, label, bg, fg, href }) => (
          <Link key={label} href={href}>
            <div className="rounded-xl px-2 py-3 flex flex-col items-center gap-1.5 text-center cursor-pointer" style={{ backgroundColor: bg }}>
              <Icon className="w-4 h-4" style={{ color: fg }} strokeWidth={2} />
              <span className="font-semibold leading-tight" style={{ fontSize: 10.5, color: INK }}>{label}</span>
            </div>
          </Link>
        ))}
      </div>

      {/* Trending fashion */}
      <div className="px-5 mt-6">
        <div className="flex items-end justify-between mb-2.5">
          <div>
            <span className="font-semibold tracking-widest" style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9.5, color: MINT }}>TRENDING</span>
            <h3 className="font-bold mt-0.5" style={{ fontFamily: "'Sora', sans-serif", color: INK, fontSize: 15 }}>Step into fashion</h3>
          </div>
          <Link href="/category/Fashion">
            <button className="font-semibold flex items-center gap-0.5 cursor-pointer" style={{ fontSize: 11.5, color: `${INK}99` }}>
              See all <ChevronRight className="w-3 h-3" />
            </button>
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {trendingProducts.length >= 2 ? (
            trendingProducts.map((p) => (
              <Link href={`/product/${p.slug}`} key={p._id}>
                <div className="rounded-xl overflow-hidden bg-white cursor-pointer" style={{ border: "1px solid rgba(0,0,0,0.05)" }}>
                  <div className="aspect-square flex items-center justify-center relative" style={{ backgroundColor: CARD_IMG_BG }}>
                    {p.images && p.images[0] ? (
                      <Image src={p.images[0].url} alt={p.name} layout="fill" objectFit="cover" className="mix-blend-multiply p-2" />
                    ) : (
                      <Shirt className="w-9 h-9" style={{ color: `${INK}40` }} strokeWidth={1} />
                    )}
                  </div>
                  <div className="p-2.5">
                    <p className="font-semibold truncate" style={{ fontSize: 12, color: INK }}>{p.name}</p>
                    <p className="mt-0.5" style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11.5, color: `${INK}99` }}>₦{p.discountPrice || p.originalPrice}</p>
                  </div>
                </div>
              </Link>
            ))
          ) : (
            <>
              {/* Fallbacks if no data */}
              <div className="rounded-xl overflow-hidden bg-white cursor-pointer" style={{ border: "1px solid rgba(0,0,0,0.05)" }}>
                <div className="aspect-square flex items-center justify-center" style={{ backgroundColor: CARD_IMG_BG }}>
                  <Shirt className="w-9 h-9" style={{ color: `${INK}40` }} strokeWidth={1} />
                </div>
                <div className="p-2.5">
                  <p className="font-semibold" style={{ fontSize: 12, color: INK }}>Uniform jacket</p>
                  <p className="mt-0.5" style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11.5, color: `${INK}99` }}>₦8,500</p>
                </div>
              </div>
              <div className="rounded-xl overflow-hidden bg-white cursor-pointer" style={{ border: "1px solid rgba(0,0,0,0.05)" }}>
                <div className="aspect-square flex items-center justify-center" style={{ backgroundColor: CARD_IMG_BG }}>
                  <span style={{ fontSize: 30 }}>👟</span>
                </div>
                <div className="p-2.5">
                  <p className="font-semibold" style={{ fontSize: 12, color: INK }}>Air Force 1</p>
                  <p className="mt-0.5" style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11.5, color: `${INK}99` }}>₦32,000</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Sponsored */}
      <div className="px-5 mt-6 pb-8">
        <div className="mb-2.5">
          <span className="font-semibold tracking-widest" style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 9.5, color: GOLD }}>HANDPICKED</span>
          <h3 className="font-bold mt-0.5" style={{ fontFamily: "'Sora', sans-serif", color: INK, fontSize: 15 }}>Sponsored for you</h3>
        </div>
        <div className="rounded-xl overflow-hidden bg-white relative" style={{ border: "1px solid rgba(0,0,0,0.05)", width: "47%" }}>
          <button
            onClick={() => toggleWishlist('sponsored')}
            className="absolute top-2 right-2 z-10 rounded-full flex items-center justify-center cursor-pointer"
            style={{ backgroundColor: "rgba(255,255,255,0.9)", width: 24, height: 24 }}
          >
            <Heart className="w-3 h-3" style={{ color: wishlisted['sponsored'] ? CORAL : `${INK}80`, fill: wishlisted['sponsored'] ? CORAL : "none" }} strokeWidth={2} />
          </button>
          <div
            className="absolute top-2 left-2 z-10 font-bold rounded"
            style={{ backgroundColor: CORAL, color: "#fff", fontSize: 9.5, padding: "3px 6px", transform: "rotate(-6deg)", border: "1px dashed rgba(255,255,255,0.6)" }}
          >
            -20%
          </div>
          <div className="aspect-square flex items-center justify-center" style={{ backgroundColor: CARD_IMG_BG }}>
            <span style={{ fontSize: 30 }}>👟</span>
          </div>
          <div className="p-2.5">
            <p className="font-semibold" style={{ fontSize: 12, color: INK }}>Elite runner</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <p style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11.5, color: INK }}>₦14,400</p>
              <p style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: `${INK}66`, textDecoration: "line-through" }}>₦18,000</p>
            </div>
          </div>
        </div>
      </div>

      {/* Chat FAB */}
      <Link href="/support">
        <button className="fixed bottom-4 right-4 rounded-full shadow-lg flex items-center justify-center cursor-pointer z-50" style={{ backgroundColor: INK, width: 44, height: 44 }}>
          <MessageCircle className="w-5 h-5" style={{ color: "#fff" }} strokeWidth={2} />
        </button>
      </Link>
    </div>
  );
}
