
import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/router";

const slides = [
  {
    id: 1,
    eyebrow: "THE BIG DEAL",
    tag: "DEALS YOU DON'T WANT TO MISS",
    title: "Everything you need. Less than you expect.",
    description:
      "Discover great products, everyday essentials and amazing deals, all in one marketplace.",
    button: "Explore deals",
    link: "/deals",
    image: "/images/bannerImgOn.png",
    color: "#F5A000",
    number: "01",
  },
  {
    id: 2,
    eyebrow: "DISCOVER MORE",
    tag: "SOMETHING FOR EVERYONE",
    title: "Find your next favourite thing.",
    description:
      "Explore fashion, lifestyle, home essentials and everything in between.",
    button: "Shop categories",
    link: "/categories",
    image: "/images/bannerImgThre.jpg",
    color: "#F5A000",
    number: "02",
  },
  {
    id: 3,
    eyebrow: "TECH & ELECTRONICS",
    tag: "UPGRADE YOUR EVERYDAY",
    title: "Good technology. Better everyday living.",
    description:
      "Discover gadgets and electronics that make everyday life easier.",
    button: "Explore technology",
    link: "/category/gadgets-electronics",
    image: "/images/bannerImgFou.jpg",
    color: "#F5A000",
    number: "03",
  },
];

export default function HeroPage() {
  const router = useRouter();

  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const slide = slides[active];

  const next = () => {
    setActive((prev) => (prev + 1) % slides.length);
  };

  const previous = () => {
    setActive((prev) =>
      prev === 0 ? slides.length - 1 : prev - 1
    );
  };

  useEffect(() => {
    if (paused) return;

    const timer = setInterval(next, 6500);

    return () => clearInterval(timer);
  }, [paused]);

  return (
    <section className="w-full px-3 sm:px-5 lg:px-8 mt-3 mb-8">

      <div
        className="relative max-w-[1500px] mx-auto"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >

        <div
          className="
            relative overflow-hidden
            bg-[#102E24]
            rounded-2xl md:rounded-[26px]
            shadow-[0_15px_45px_rgba(16,46,36,0.12)]
            min-h-[490px]
            sm:min-h-[430px]
            lg:min-h-[470px]
            xl:min-h-[500px]
          "
        >

          {/* BACKGROUND DECORATION */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">

            <div className="
              absolute -right-24 -top-32
              w-[500px] h-[500px]
              rounded-full border border-white/[0.07]
            " />

            <div className="
              absolute right-[12%] bottom-[-280px]
              w-[550px] h-[550px]
              rounded-full border border-white/[0.07]
            " />

            <div className="
              absolute left-0 top-0 w-full h-full
              bg-gradient-to-r from-[#102E24]
              via-[#102E24]/95 to-transparent
            " />

          </div>

          {/* SLIDE */}
          <div
            key={slide.id}
            className="
              relative z-10
              grid grid-cols-12
              min-h-[490px]
              sm:min-h-[430px]
              lg:min-h-[470px]
              xl:min-h-[500px]
              animate-[heroEnter_0.55s_ease-out]
            "
          >

            {/* LEFT: TEXT */}
            <div className="
              col-span-12
              md:col-span-6
              relative z-20
              flex flex-col justify-center
              px-6 pt-8 pb-32
              sm:px-9 sm:py-12
              lg:px-14
              xl:px-20
              md:pb-16
            ">

              {/* EYEBROW */}
              <div className="
                flex items-center gap-2
                w-fit mb-5
                rounded-full
                border border-white/15
                bg-white/[0.07]
                px-3 py-2
              ">
                <span className="
                  w-2 h-2 rounded-full
                  bg-[#FFA500]
                " />

                <span className="
                  text-[9px] sm:text-[10px]
                  font-extrabold tracking-[0.18em]
                  text-white/85 uppercase
                ">
                  {slide.eyebrow}
                </span>
              </div>

              {/* HEADLINE */}
              <h1 className="
                max-w-[600px]
                text-[34px]
                sm:text-4xl
                lg:text-[48px]
                xl:text-[58px]
                font-black
                leading-[1.05]
                tracking-[-0.045em]
                text-white
              ">
                {slide.title}
              </h1>

              {/* DESCRIPTION */}
              <p className="
                max-w-[420px]
                mt-4
                text-[12px]
                sm:text-sm
                lg:text-base
                leading-relaxed
                text-white/65
              ">
                {slide.description}
              </p>

              {/* BUTTONS */}
              <div className="
                flex items-center gap-4
                mt-6 sm:mt-8
              ">

                <button
                  onClick={() => router.push(slide.link)}
                  className="
                    group
                    inline-flex items-center gap-4
                    rounded-full
                    bg-[#FFA500]
                    hover:bg-[#FFB52E]
                    text-[#17251F]
                    px-6 py-3.5
                    sm:px-7 sm:py-4
                    text-xs sm:text-sm
                    font-extrabold
                    shadow-lg shadow-orange-500/20
                    transition-all duration-300
                    hover:-translate-y-1
                    active:scale-95
                  "
                >
                  {slide.button}

                  <span className="
                    text-lg
                    transition-transform
                    group-hover:translate-x-1
                  ">
                    →
                  </span>
                </button>

              </div>

              {/* DESKTOP TAG */}
              <div className="
                hidden md:flex
                items-center gap-3
                mt-12
              ">
                <span className="w-8 h-px bg-white/40" />

                <span className="
                  text-[9px] font-bold
                  tracking-[0.2em]
                  text-white/45
                ">
                  {slide.tag}
                </span>
              </div>

            </div>

            {/* RIGHT: PRODUCT IMAGE */}
            <div className="
              col-span-5
              md:col-span-6
              absolute
              right-0 bottom-0
              w-[56%] h-[230px]
              sm:h-[290px]
              md:relative md:w-auto
              md:h-auto
              md:col-start-7
              md:row-start-1
              md:min-h-full
              flex items-center justify-center
            ">

              {/* PRODUCT SPOTLIGHT */}
              <div className="
                absolute
                w-[210px] h-[210px]
                sm:w-[290px] sm:h-[290px]
                lg:w-[390px] lg:h-[390px]
                xl:w-[430px] xl:h-[430px]
                rounded-full
                bg-[#F5A000]
                opacity-90
                blur-[1px]
              " />

              {/* LIGHT EFFECT */}
              <div className="
                absolute
                w-[260px] h-[260px]
                sm:w-[360px] sm:h-[360px]
                lg:w-[480px] lg:h-[480px]
                rounded-full
                bg-[#F5A000]/20
                blur-[55px]
              " />

              {/* IMAGE */}
              <div className="
                relative z-10
                w-full
                h-[210px]
                sm:h-[280px]
                md:h-[340px]
                lg:h-[420px]
                xl:h-[450px]
                animate-[heroFloat_5s_ease-in-out_infinite]
              ">

                <Image
                  src={slide.image}
                  alt={slide.title}
                  fill
                  priority={active === 0}
                  sizes="
                    (max-width: 767px) 55vw,
                    (max-width: 1200px) 50vw,
                    650px
                  "
                  className="
                    object-contain
                    drop-shadow-[0_25px_35px_rgba(0,0,0,0.3)]
                  "
                />

              </div>

            </div>

          </div>

          {/* MOBILE TAG */}
          <div className="
            absolute bottom-[100px]
            left-6 z-20
            md:hidden
          ">
            <span className="
              text-[9px]
              font-bold tracking-[0.16em]
              text-white/45
            ">
              {slide.tag}
            </span>
          </div>

          {/* SLIDE CONTROLS */}
          <div className="
            absolute bottom-5
            left-6 right-6
            sm:left-9 sm:right-9
            lg:left-14 lg:right-14
            z-30
            flex items-center justify-between
          ">

            {/* INDICATORS */}
            <div className="flex items-center gap-2">

              {slides.map((item, index) => (
                <button
                  key={item.id}
                  onClick={() => setActive(index)}
                  aria-label={`Go to slide ${index + 1}`}
                  aria-current={active === index ? "true" : undefined}
                  className="
                    h-2.5 flex items-center
                    cursor-pointer
                  "
                >
                  <span className={`
                    block h-[4px] rounded-full
                    transition-all duration-300
                    ${
                      active === index
                        ? "w-10 sm:w-12 bg-[#FFA500]"
                        : "w-3 bg-white/30 hover:bg-white/70"
                    }
                  `} />
                </button>
              ))}

              <span className="
                ml-2 text-[9px]
                font-bold tracking-widest
                text-white/45
              ">
                {slide.number} / 03
              </span>

            </div>

            {/* DESKTOP ARROWS */}
            <div className="hidden sm:flex items-center gap-2">

              <button
                onClick={previous}
                aria-label="Previous slide"
                className="
                  w-9 h-9 rounded-full
                  border border-white/20
                  text-white
                  hover:bg-white hover:text-[#102E24]
                  transition-all
                "
              >
                ←
              </button>

              <button
                onClick={next}
                aria-label="Next slide"
                className="
                  w-9 h-9 rounded-full
                  border border-white/20
                  text-white
                  hover:bg-white hover:text-[#102E24]
                  transition-all
                "
              >
                →
              </button>

            </div>

          </div>

        </div>

      </div>

      <style jsx global>{`
        @keyframes heroEnter {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes heroFloat {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-9px);
          }
        }
      `}</style>

    </section>
  );
}
