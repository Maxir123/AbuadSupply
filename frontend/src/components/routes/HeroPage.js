import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/router";
import dynamic from "next/dynamic";

// Smooth CSS import for slick carousel
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";

const Slider = dynamic(() => import("react-slick"), { ssr: false });

// --- Configuration Data (Condensed & Punchy for Mobile Retail Vibe) ---
const bannerData = [
  {
    src: "/images/bannerImgOn.png",
    eyebrow: "DEALS OF THE DAY",
    title: "Shop the Best Deals Today",
    subtitle: "Top brands at unbeatable campus prices with fast delivery.",
    buttonText: "Shop Now",
    link: "/deals",
    bg: "from-amber-100 via-yellow-50 to-orange-100",
    text: "text-slate-900",
    badgeBg: "bg-amber-500/10 text-amber-800 border-amber-200",
  },
  {
    src: "/images/bannerImgThre.jpg",
    eyebrow: "SUPERSTORE",
    title: "Explore Every Category & Style",
    subtitle: "Fashion, tech, and hostel essentials curated all in one place.",
    buttonText: "Browse All",
    link: "/categories",
    bg: "from-sky-100 via-blue-50 to-cyan-100",
    text: "text-slate-900",
    badgeBg: "bg-sky-500/10 text-sky-800 border-sky-200",
  },
  {
    src: "/images/bannerImgFou.jpg",
    eyebrow: "TECH & GADGETS",
    title: "Power Up With Smart Tech",
    subtitle: "Latest innovative gadgets and smart devices for everyday use.",
    buttonText: "Shop Tech",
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
    onClick={(e) => {
      e.stopPropagation();
      onClick?.();
    }}
    aria-label="Previous slide"
    className="absolute left-4 md:left-6 top-1/2 z-20 -translate-y-1/2 h-9 w-9 md:h-11 md:w-11 rounded-full bg-white/80 backdrop-blur-md shadow-md flex items-center justify-center border border-slate-200/50 hover:bg-white transition-all duration-300 hover:scale-110 active:scale-95 group cursor-pointer"
  >
    <span className="text-lg md:text-xl font-light text-slate-700 group-hover:text-slate-900 transition-colors">
      ‹
    </span>
  </button>
);

const NextArrow = ({ onClick }) => (
  <button
    type="button"
    onClick={(e) => {
      e.stopPropagation();
      onClick?.();
    }}
    aria-label="Next slide"
    className="absolute right-4 md:right-6 top-1/2 z-20 -translate-y-1/2 h-9 w-9 md:h-11 md:w-11 rounded-full bg-white/80 backdrop-blur-md shadow-md flex items-center justify-center border border-slate-200/50 hover:bg-white transition-all duration-300 hover:scale-110 active:scale-95 group cursor-pointer"
  >
    <span className="text-lg md:text-xl font-light text-slate-700 group-hover:text-slate-900 transition-colors">
      ›
    </span>
  </button>
);

// --- E-Commerce Optimized Slide (Amazon / Jumia Vibe) ---
const BannerSlide = ({ item, isPriority, onBtnClick }) => (
  <div className="outline-none">
    <section
      className={`relative w-full overflow-hidden bg-gradient-to-br ${item.bg} h-[130px] xs:h-[150px] sm:h-[380px] md:h-[480px] flex items-center`}
    >
      {/* Soft aesthetic background accent */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.5),transparent_60%)] pointer-events-none" />

      <div className="relative z-10 w-full px-2 xs:px-3 sm:px-8 md:px-12 max-w-7xl mx-auto h-full flex items-center">
        {/* Responsive Grid: Horizontal side-by-side on ALL screens for native app feel */}
        <div className="grid grid-cols-12 gap-1 sm:gap-6 md:gap-12 items-center w-full">
          
          {/* Text Content Side (Spans 7 cols on mobile, 6 on desktop) */}
          <div className="col-span-7 md:col-span-6 flex flex-col justify-center text-left z-10 py-1 sm:py-2">
            <div
              className={`mb-0.5 sm:mb-3.5 inline-flex items-center gap-1 w-fit rounded-full border px-1 sm:px-3 py-0 sm:py-1 text-[7px] sm:text-xs font-extrabold tracking-wider uppercase shadow-2xs ${item.badgeBg}`}
            >
              <span>⚡</span>
              <span className="truncate max-w-[100px] sm:max-w-none">{item.eyebrow}</span>
            </div>

            <h2
              className={`text-sm xs:text-base sm:text-3xl md:text-4xl lg:text-5xl font-black tracking-tight leading-[1.1] sm:leading-[1.12] ${item.text} line-clamp-2`}
            >
              {item.title}
            </h2>

            <p
              className={`mt-0.5 sm:mt-3 text-[8px] xs:text-[9px] sm:text-sm md:text-base lg:text-lg leading-tight sm:leading-relaxed opacity-80 ${item.text} line-clamp-2 max-w-md`}
            >
              {item.subtitle}
            </p>

            <button
              onClick={() => onBtnClick(item.link)}
              className="mt-1.5 sm:mt-6 w-fit rounded-full bg-slate-900 px-2.5 sm:px-8 py-1 sm:py-3 text-[9px] xs:text-[10px] sm:text-sm font-bold text-white shadow-md shadow-slate-900/15 transition-all duration-300 hover:bg-slate-800 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 active:scale-98 cursor-pointer flex items-center gap-1 group"
            >
              <span>{item.buttonText}</span>
              <span className="transition-transform duration-200 group-hover:translate-x-0.5 font-normal">→</span>
            </button>
          </div>

          {/* Image Side (Spans 5 cols on mobile, 6 on desktop) */}
          <div className="col-span-5 md:col-span-6 relative flex items-center justify-center h-full pointer-events-none">
            <div className="relative h-[80px] xs:h-[100px] sm:h-[260px] md:h-[340px] lg:h-[380px] w-full max-w-[110px] sm:max-w-xs md:max-w-md">
              <Image
                src={item.src}
                alt={item.title}
                fill
                priority={isPriority}
                className="object-contain drop-shadow-[0_15px_25px_rgba(0,0,0,0.15)] transition-transform duration-500 hover:scale-105"
                sizes="(max-width: 640px) 40vw, (max-width: 1024px) 50vw, 500px"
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
    dotsClass:
      "slick-dots !absolute bottom-2.5 sm:bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center justify-center gap-1.5 sm:gap-2 m-0 p-0 list-none [&>li]:!w-auto [&>li]:!h-auto [&>li]:!m-0",
    customPaging: (i) => (
      <button
        type="button"
        className={`transition-all duration-300 rounded-full h-2 sm:h-2.5 block ${
          i === activeSlide
            ? "w-6 sm:w-8 bg-slate-900"
            : "w-2 sm:w-2.5 bg-slate-400/60 hover:bg-slate-600"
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
    <div className="w-full overflow-hidden relative bg-slate-50 mb-6 sm:mb-9 rounded-b-xl sm:rounded-none shadow-xs">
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