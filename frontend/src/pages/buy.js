import React from 'react';
import Head from 'next/head';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import Link from 'next/link';
import { 
  ShoppingCart, ShieldCheck, Zap, 
  MapPin, Gift, Trophy, ArrowRight, UserPlus, Star
} from 'lucide-react';

const BuyerLandingPage = () => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans overflow-x-hidden">
      <Head>
        <title>How to Buy - AbuadSupply</title>
        <meta name="description" content="Learn how to shop safely, get direct-to-room delivery, and earn loyalty points on AbuadSupply." />
      </Head>

      <Header />

      <main className="flex-1">
        {/* ── Hero – ultra thin ── */}
        <section className="relative bg-gradient-to-br from-blue-900 via-sky-800 to-blue-700 text-white pt-6 pb-10 sm:pt-10 sm:pb-16 md:pt-20 md:pb-28">
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay"></div>
          
          <div className="container mx-auto px-3 sm:px-4 relative z-10 text-center">
            <span className="inline-flex items-center gap-1 bg-white/20 hover:bg-white/30 text-white border-none px-2 py-0.5 sm:px-3 sm:py-1 rounded-full mb-2 sm:mb-4 text-[8px] sm:text-xs font-medium backdrop-blur-sm transition-colors">
              <Star className="w-2 h-2 sm:w-3 sm:h-3 text-amber-300 fill-amber-300" /> Rated #1
            </span>
            <h1 className="text-xl sm:text-3xl md:text-5xl lg:text-6xl font-extrabold tracking-tight mb-2 sm:mb-4 bg-clip-text text-transparent bg-gradient-to-r from-white to-blue-200 leading-tight">
              Shop smart on campus.
            </h1>
            <p className="text-[10px] sm:text-sm md:text-xl text-blue-100 max-w-2xl mx-auto mb-4 sm:mb-6">
              Order food, gadgets & essentials. Delivered to your room.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3">
              <Link href="/products" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto bg-white text-blue-900 hover:bg-blue-50 px-4 sm:px-6 py-2 sm:py-3 rounded-xl font-bold text-[10px] sm:text-sm transition-all flex items-center justify-center gap-1.5 shadow-md">
                  Start Shopping <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4" />
                </button>
              </Link>
              <Link href="#rewards" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto bg-blue-800/50 hover:bg-blue-800 border border-blue-400/30 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-xl font-bold text-[10px] sm:text-sm backdrop-blur-md flex items-center justify-center">
                  Rewards
                </button>
              </Link>
            </div>
          </div>
        </section>

        {/* ── Why Buy – compact cards ── */}
        <section className="py-6 sm:py-12 md:py-16 bg-white">
          <div className="container mx-auto px-3 sm:px-4">
            <div className="text-center mb-4 sm:mb-8">
              <h2 className="text-base sm:text-2xl md:text-3xl font-bold text-slate-900 mb-1 sm:mb-2">Why AbuadSupply?</h2>
              <p className="text-[10px] sm:text-sm text-slate-600 max-w-2xl mx-auto">No scams, no long walks – just easy shopping.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-5 max-w-6xl mx-auto">
              {[
                {
                  icon: <Zap className="w-4 h-4 sm:w-5 sm:h-6 text-amber-500" />,
                  title: "Fast & Reliable",
                  desc: "Vendors process orders quickly. We monitor performance.",
                  bg: "bg-amber-50"
                },
                {
                  icon: <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-6 text-emerald-500" />,
                  title: "Safe Payments",
                  desc: "Funds held securely until you receive your order.",
                  bg: "bg-emerald-50"
                },
                {
                  icon: <MapPin className="w-4 h-4 sm:w-5 sm:h-6 text-blue-500" />,
                  title: "Room Delivery",
                  desc: "We bring your packages straight to your hostel door.",
                  bg: "bg-blue-50"
                }
              ].map((feature, idx) => (
                <div key={idx} className="p-3 sm:p-5 rounded-2xl border border-slate-100 bg-white hover:shadow-md transition group">
                  <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl ${feature.bg} flex items-center justify-center mb-2 sm:mb-3 group-hover:scale-110 transition`}>
                    {feature.icon}
                  </div>
                  <h3 className="text-xs sm:text-base font-bold text-slate-900 mb-0.5 sm:mb-1">{feature.title}</h3>
                  <p className="text-[10px] sm:text-sm text-slate-600 leading-tight">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Rewards – compressed ── */}
        <section id="rewards" className="py-6 sm:py-12 md:py-16 bg-slate-50 border-y border-slate-200">
          <div className="container mx-auto px-3 sm:px-4">
            <div className="text-center mb-4 sm:mb-8">
              <h2 className="text-base sm:text-2xl md:text-3xl font-bold text-slate-900 mb-1 sm:mb-2">Earn as you spend</h2>
              <p className="text-[10px] sm:text-sm text-slate-600 max-w-2xl mx-auto">Turn everyday spending into rewards.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-5 max-w-6xl mx-auto">
              {/* Points */}
              <div className="bg-white p-3 sm:p-6 rounded-2xl shadow-md border border-slate-100 relative overflow-hidden group">
                <div className="hidden sm:block absolute top-0 right-0 p-2 opacity-5 group-hover:opacity-10">
                  <Gift className="w-16 sm:w-20 h-16 sm:h-20 text-indigo-500" />
                </div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-indigo-100 flex items-center justify-center mb-2 sm:mb-3">
                  <Gift className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-indigo-600" />
                </div>
                <h3 className="text-xs sm:text-lg font-bold text-slate-900 mb-1 sm:mb-2">Reward Points</h3>
                <p className="text-[10px] sm:text-sm text-slate-600 leading-tight">
                  Earn points on every purchase. Use them for discounts or even free items!
                </p>
              </div>

              {/* Leaderboard – still prominent but compact */}
              <div className="bg-gradient-to-br from-amber-400 to-orange-500 p-3 sm:p-6 rounded-2xl shadow-lg relative overflow-hidden text-white group md:-translate-y-0 lg:-translate-y-2">
                <div className="hidden sm:block absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20">
                  <Trophy className="w-20 sm:w-28 h-20 sm:h-28 text-white" />
                </div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/20 flex items-center justify-center mb-2 sm:mb-3 backdrop-blur-sm">
                  <Trophy className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-white" />
                </div>
                <h3 className="text-xs sm:text-lg font-bold text-white mb-1 sm:mb-2">Leaderboard</h3>
                <p className="text-[10px] sm:text-sm text-white/90 mb-3 sm:mb-4 leading-tight">
                  Compete for prizes and badges as top buyer of the month!
                </p>
                <Link href="/leaderboard">
                  <button className="bg-white/20 hover:bg-white/30 backdrop-blur-md text-white font-bold py-1 px-3 sm:py-2 sm:px-4 rounded-xl text-[10px] sm:text-sm flex items-center gap-1 w-full sm:w-auto justify-center">
                    View <ArrowRight className="w-3 h-3" />
                  </button>
                </Link>
              </div>

              {/* Referrals */}
              <div className="bg-white p-3 sm:p-6 rounded-2xl shadow-md border border-slate-100 relative overflow-hidden group">
                <div className="hidden sm:block absolute top-0 right-0 p-2 opacity-5 group-hover:opacity-10">
                  <UserPlus className="w-16 sm:w-20 h-16 sm:h-20 text-emerald-500" />
                </div>
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-emerald-100 flex items-center justify-center mb-2 sm:mb-3">
                  <UserPlus className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-emerald-600" />
                </div>
                <h3 className="text-xs sm:text-lg font-bold text-slate-900 mb-1 sm:mb-2">Refer & Earn</h3>
                <p className="text-[10px] sm:text-sm text-slate-600 leading-tight">
                  Share your code. Earn points when friends buy. Get bonuses if they become vendors.
                </p>
                <Link href="/user/referrals">
                  <button className="text-emerald-600 font-bold hover:text-emerald-700 text-[10px] sm:text-sm flex items-center gap-1 mt-1">
                    Get code <ArrowRight className="w-3 h-3" />
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── How it works – super compact ── */}
        <section className="py-6 sm:py-10 md:py-16 bg-white">
          <div className="container mx-auto px-3 sm:px-4 max-w-5xl">
            <h2 className="text-center text-base sm:text-2xl md:text-3xl font-bold text-slate-900 mb-4 sm:mb-8">How it works</h2>
            <div className="flex flex-row justify-around items-start gap-2 sm:gap-6 relative">
              {/* line hidden on mobile */}
              <div className="hidden md:block absolute top-5 left-[15%] right-[15%] h-0.5 bg-slate-200 -z-10"></div>
              {[
                { num: 1, title: "Browse", desc: "Find products" },
                { num: 2, title: "Pay", desc: "Secure checkout" },
                { num: 3, title: "Receive", desc: "Delivered to you" }
              ].map((step, i) => (
                <div key={i} className="text-center flex-1">
                  <div className="w-10 h-10 sm:w-14 sm:h-14 md:w-20 md:h-20 bg-slate-50 border-4 border-white shadow-md rounded-full flex items-center justify-center text-sm sm:text-lg md:text-2xl font-bold text-blue-600 mx-auto mb-1 sm:mb-2 z-10 relative">
                    {step.num}
                  </div>
                  <h4 className="text-[10px] sm:text-sm font-bold text-slate-900">{step.title}</h4>
                  <p className="text-[8px] sm:text-xs text-slate-500">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FINAL CTA – ULTRA MINIMISED ── */}
        <section className="py-6 sm:py-10 md:py-16 bg-blue-900 text-center px-3 sm:px-4 relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10 mix-blend-overlay"></div>
          <div className="relative z-10 max-w-2xl mx-auto">
            <ShoppingCart className="w-8 h-8 sm:w-10 sm:h-10 md:w-14 md:h-14 text-sky-400 mx-auto mb-2 sm:mb-3" />
            <h2 className="text-base sm:text-2xl md:text-4xl font-bold text-white mb-2 sm:mb-3">
              Ready to shop?
            </h2>
            <Link href="/products">
              <button className="w-full sm:w-auto bg-white text-blue-900 hover:bg-blue-50 px-5 sm:px-8 py-2 sm:py-3.5 rounded-xl font-bold text-xs sm:text-base transition-all hover:scale-105 shadow-xl flex items-center justify-center gap-2 mx-auto">
                Browse Products <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default BuyerLandingPage;