import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/router";
import dynamic from "next/dynamic";

// Smooth CSS import for slick carousel
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";

const Slider = dynamic(() => import("react-slick"), { ssr: false });

// --- Configuration Data ---
const bannerData = [
  {
    src: "/images/bannerImgOn.png",
    eyebrow: "DEALS OF THE DAY",
    title: "Shop the Best Deals Today",
    subtitle: "Shop top brands at affordable prices with fast, reliable delivery.",
    buttonText: "Shop Now",
    link: "/deals",
    bg: "from-amber-100 via-yellow-50 to-orange-100",
    text: "text-slate-900",
    badgeBg: "bg-amber-500/10 text-amber-800 border-amber-200",
  },
  {
   src: "/images/bannerImgThre.jpg",
eyebrow: "CATEGORIES & COLLECTIONS",
title: "Explore Every Category, Find Your Style.",
subtitle: "Discover curated collections across fashion, tech, home essentials, and more—all in one place.",
buttonText: "Browse Collections",
link: "/categories",
bg: "from-sky-100 via-blue-50 to-cyan-100",
text: "text-slate-900",
badgeBg: "bg-sky-500/10 text-sky-800 border-sky-200",
  },
  {
 src: "/images/bannerImgFou.jpg",
eyebrow: "GADGETS & ELECTRONICS",
title: "Power Up Your Life with Smart Tech.",
subtitle: "Discover the latest gadgets, electronics, and innovative devices for everyday use.",
buttonText: "Shop Electronics",
link: "/category/gadgets-electronics",
bg: "from-blue-100 via-sky-50 to-indigo-100",
text: "text-blue-950",
badgeBg: "bg-blue-500/10 text-blue-800 border-blue-200",
  },
];

// --- Sub-Components ---
const PrevArrow = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Previous slide"
    className="absolute left-6 top-1/2 z-20 -translate-y-1/2 h-11 w-11 rounded-full bg-white/80 backdrop-blur-md shadow-md flex items-center justify-center border border-slate-200/50 hover:bg-white transition-all duration-300 hover:scale-110 active:scale-95 group"
  >
    <span className="text-xl font-light text-slate-700 group-hover:text-slate-900 transition-colors">‹</span>
  </button>
);

const NextArrow = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Next slide"
    className="absolute right-6 top-1/2 z-20 -translate-y-1/2 h-11 w-11 rounded-full bg-white/80 backdrop-blur-md shadow-md flex items-center justify-center border border-slate-200/50 hover:bg-white transition-all duration-300 hover:scale-110 active:scale-95 group"
  >
    <span className="text-xl font-light text-slate-700 group-hover:text-slate-900 transition-colors">›</span>
  </button>
);

const BannerSlide = ({ item, isPriority, onBtnClick }) => (
  <div className="outline-none">
    <section className={`relative w-full overflow-hidden bg-gradient-to-br ${item.bg} min-h-[420px] sm:min-h-[460px] md:min-h-[500px] flex items-center`}>
      {/* Soft aesthetic background accent */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.4),transparent_50%)]" />
      
      <div className="relative z-10 w-full px-6 py-12 sm:px-12 md:py-16 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12 items-center">
          
          {/* Text content side */}
          <div className="flex flex-col justify-center text-center md:text-left order-2 md:order-1 items-center md:items-start">
            <div className={`mb-4 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wider uppercase shadow-sm ${item.badgeBg}`}>
              <span className="text-sm">⚡</span>
              <span>{item.eyebrow}</span>
            </div>

            <h2 className={`max-w-xl text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl lg:leading-[1.15] ${item.text}`}>
              {item.title}
            </h2>

            <p className={`mt-4 max-w-md text-base leading-relaxed sm:text-lg opacity-80 ${item.text}`}>
              {item.subtitle}
            </p>

            <button
              onClick={() => onBtnClick(item.link)}
              className="mt-6 sm:mt-8 w-fit rounded-full bg-slate-900 px-8 py-3 text-sm font-bold text-white shadow-lg shadow-slate-900/10 transition-all duration-300 hover:bg-slate-800 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 active:scale-98"
            >
              {item.buttonText}
            </button>
          </div>

          {/* Image Side */}
          <div className="relative flex items-center justify-center order-1 md:order-2">
            <div className="relative h-[200px] w-full max-w-xs sm:h-[240px] md:h-[280px] lg:h-[320px] transform hover:scale-102 transition-transform duration-500 ease-out">
              <Image
                src={item.src}
                alt={item.title}
                fill
                priority={isPriority}
                className="object-contain drop-shadow-[0_20px_30px_rgba(0,0,0,0.12)]"
                sizes="(max-width: 768px) 100vw, 50vw"
              />
            </div>
          </div>

        </div>
      </div>
    </section>
  </div>
);

// --- Main Component ---
const HeroPage = () => {
  const [activeSlide, setActiveSlide] = useState(0);
  const router = useRouter();

  const settings = {
    dots: true,
    infinite: true,
    autoplay: true,
    autoplaySpeed: 6000,
    speed: 800,
    slidesToShow: 1,
    slidesToScroll: 1,
    arrows: true,
    prevArrow: <PrevArrow />,
    nextArrow: <NextArrow />,
    beforeChange: (_, next) => setActiveSlide(next),
    dotsClass: "slick-dots !absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center justify-center gap-2 m-0 p-0 list-none",
    customPaging: (i) => (
      <button
        className={`transition-all duration-300 rounded-full h-2.5 ${
          i === activeSlide
            ? "w-8 bg-slate-900"
            : "w-2.5 bg-slate-400/60 hover:bg-slate-600"
        }`}
        aria-label={`Go to slide ${i + 1}`}
      />
    ),
    responsive: [
      {
        breakpoint: 768,
        settings: {
          arrows: false,
        },
      },
    ],
  };

  return (
    <div className="w-full overflow-hidden relative bg-slate-50 mb-9">
      <Slider {...settings}>
        {bannerData.map((item, index) => (
          <BannerSlide 
            key={index} 
            item={item} 
            isPriority={index === 0} 
            onBtnClick={(link) => router.push(link)} 
          />
        ))}
      </Slider>
    </div>
  );
};

export default HeroPage;