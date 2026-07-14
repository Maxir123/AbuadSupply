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
        {/* Hero Section */}
        <section className="relative bg-gradient-to-br from-blue-900 via-sky-800 to-blue-700 text-white pt-16 pb-20 md:pt-24 md:pb-32">
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay"></div>
          
          <div className="container mx-auto px-4 relative z-10 text-center">
            <span className="inline-flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white border-none px-3 py-1.5 md:px-4 rounded-full mb-5 md:mb-6 text-xs md:text-sm font-medium backdrop-blur-sm transition-colors">
              <Star className="w-3 h-3 md:w-4 md:h-4 text-amber-300 fill-amber-300" /> Rated #1 Campus Marketplace
            </span>
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight mb-5 md:mb-6 bg-clip-text text-transparent bg-gradient-to-r from-white to-blue-200">
              The smartest way to <br className="hidden md:block"/> shop on campus.
            </h1>
            <p className="text-base sm:text-lg md:text-2xl text-blue-100 max-w-2xl mx-auto mb-8 md:mb-10 font-medium">
              Order food, gadgets, and essentials. Get it delivered straight to your room. Earn points while you do it.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/products" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto bg-white text-blue-900 hover:bg-blue-50 px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl font-bold text-base sm:text-lg transition-all transform hover:scale-105 shadow-[0_0_40px_rgba(255,255,255,0.3)] flex items-center justify-center gap-2">
                  Start Shopping <ArrowRight className="w-5 h-5" />
                </button>
              </Link>
              <Link href="#rewards" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto bg-blue-800/50 hover:bg-blue-800 border border-blue-400/30 text-white px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl font-bold text-base sm:text-lg transition-all backdrop-blur-md flex items-center justify-center">
                  Explore Rewards
                </button>
              </Link>
            </div>
          </div>
        </section>

        {/* Why Buy From Us */}
        <section className="py-16 md:py-24 bg-white relative">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12 md:mb-16">
              <h2 className="text-2xl md:text-4xl font-bold text-slate-900 mb-3 md:mb-4">Why shop on AbuadSupply?</h2>
              <p className="text-base md:text-lg text-slate-600 max-w-2xl mx-auto">We've eliminated the stress of buying on campus. No more getting scammed, no more long walks.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 max-w-6xl mx-auto">
              {[
                {
                  icon: <Zap className="w-6 h-6 md:w-8 md:h-8 text-amber-500" />,
                  title: "Fast & Reliable",
                  desc: "Vendors process your orders quickly. We monitor vendor performance to ensure you get your items exactly when promised.",
                  bg: "bg-amber-50"
                },
                {
                  icon: <ShieldCheck className="w-6 h-6 md:w-8 md:h-8 text-emerald-500" />,
                  title: "100% Safe Payments",
                  desc: "Your money is safe. We hold your payment securely and only release it to the vendor once you've received your order.",
                  bg: "bg-emerald-50"
                },
                {
                  icon: <MapPin className="w-6 h-6 md:w-8 md:h-8 text-blue-500" />,
                  title: "Direct-to-Room Delivery",
                  desc: "Don't leave your hostel. Our dedicated delivery network brings your food and packages directly to your door.",
                  bg: "bg-blue-50"
                }
              ].map((feature, idx) => (
                <div key={idx} className="p-6 md:p-8 rounded-3xl border border-slate-100 bg-white hover:shadow-xl transition-all duration-300 group hover:-translate-y-1 md:hover:-translate-y-2">
                  <div className={`w-12 h-12 md:w-16 md:h-16 rounded-2xl ${feature.bg} flex items-center justify-center mb-4 md:mb-6 group-hover:scale-110 transition-transform`}>
                    {feature.icon}
                  </div>
                  <h3 className="text-lg md:text-xl font-bold text-slate-900 mb-2 md:mb-3">{feature.title}</h3>
                  <p className="text-sm md:text-base text-slate-600 leading-relaxed">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Rewards & Leaderboard */}
        <section id="rewards" className="py-16 md:py-24 bg-slate-50 border-y border-slate-200">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12 md:mb-16">
              <h2 className="text-2xl md:text-4xl font-bold text-slate-900 mb-3 md:mb-4">Earn as you spend</h2>
              <p className="text-base md:text-lg text-slate-600 max-w-2xl mx-auto">AbuadSupply rewards you for your loyalty. Turn your everyday spending into exciting perks.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 max-w-6xl mx-auto">
              
              {/* Reward Points */}
              <div className="bg-white p-6 md:p-8 rounded-3xl shadow-md border border-slate-100 relative overflow-hidden group">
                <div className="hidden sm:block absolute top-0 right-0 p-4 md:p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                  <Gift className="w-24 md:w-32 h-24 md:h-32 text-indigo-500" />
                </div>
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-indigo-100 flex items-center justify-center mb-4 md:mb-6">
                  <Gift className="w-5 h-5 md:w-6 md:h-6 text-indigo-600" />
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-slate-900 mb-3 md:mb-4">Reward Points</h3>
                <p className="text-sm md:text-base text-slate-600 mb-4 md:mb-6 leading-relaxed">
                  Earn points on every single purchase. The more you buy, the more points you rack up. Use these points to get massive discounts on future orders, or even pay for items entirely with points!
                </p>
              </div>

              {/* Leaderboard */}
              <div className="bg-gradient-to-br from-amber-400 to-orange-500 p-6 md:p-8 rounded-3xl shadow-lg relative overflow-hidden text-white group md:-translate-y-0 lg:-translate-y-4">
                <div className="hidden sm:block absolute top-0 right-0 p-4 md:p-6 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Trophy className="w-28 md:w-40 h-28 md:h-40 text-white" />
                </div>
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/20 flex items-center justify-center mb-4 md:mb-6 backdrop-blur-sm">
                  <Trophy className="w-5 h-5 md:w-6 md:h-6 text-white" />
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-white mb-3 md:mb-4">Loyalty Leaderboard</h3>
                <p className="text-sm md:text-base text-white/90 mb-4 md:mb-6 leading-relaxed">
                  Think you're the top shopper? Compete on our monthly Loyalty Leaderboard! The top buyers of the month are crowned kings & queens of the marketplace and receive exclusive cash prizes, free deliveries, and badges.
                </p>
                <Link href="/leaderboard">
                  <button className="bg-white/20 hover:bg-white/30 backdrop-blur-md text-white font-bold py-2 px-4 md:py-2.5 md:px-5 rounded-xl transition-colors text-sm flex items-center gap-2 w-full sm:w-auto justify-center">
                    View Leaderboard <ArrowRight className="w-4 h-4" />
                  </button>
                </Link>
              </div>

              {/* Referrals */}
              <div className="bg-white p-6 md:p-8 rounded-3xl shadow-md border border-slate-100 relative overflow-hidden group">
                <div className="hidden sm:block absolute top-0 right-0 p-4 md:p-6 opacity-5 group-hover:opacity-10 transition-opacity">
                  <UserPlus className="w-24 md:w-32 h-24 md:h-32 text-emerald-500" />
                </div>
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-emerald-100 flex items-center justify-center mb-4 md:mb-6">
                  <UserPlus className="w-5 h-5 md:w-6 md:h-6 text-emerald-600" />
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-slate-900 mb-3 md:mb-4">Refer & Earn</h3>
                <p className="text-sm md:text-base text-slate-600 mb-4 md:mb-6 leading-relaxed">
                  Share your unique referral code with friends. When they sign up and buy, you earn points. If they upgrade to become a Vendor, you earn a massive bonus directly to your wallet!
                </p>
                <Link href="/user/referrals">
                  <button className="text-emerald-600 font-bold hover:text-emerald-700 transition-colors flex items-center gap-1 text-sm md:text-base">
                    Get your code <ArrowRight className="w-4 h-4" />
                  </button>
                </Link>
              </div>

            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="py-16 md:py-24 bg-white">
          <div className="container mx-auto px-4 max-w-5xl">
            <div className="text-center mb-12 md:mb-16">
              <h2 className="text-2xl md:text-4xl font-bold text-slate-900">How it works</h2>
            </div>

            <div className="flex flex-col md:flex-row justify-between items-center md:items-start gap-6 md:gap-8 relative">
              {/* Decorative line – hidden on mobile */}
              <div className="hidden md:block absolute top-12 left-[10%] right-[10%] h-0.5 bg-slate-100 -z-10"></div>
              
              {[
                { num: 1, title: "Find what you love", desc: "Browse thousands of products and meals from verified student vendors." },
                { num: 2, title: "Checkout securely", desc: "Pay using your card or transfer. Your funds are protected in escrow." },
                { num: 3, title: "Get it delivered", desc: "Relax in your room while our logistics team brings your order to you." }
              ].map((step, index) => (
                <div key={index} className="text-center flex-1 max-w-[200px] md:max-w-none">
                  <div className="w-16 h-16 md:w-24 md:h-24 bg-slate-50 border-4 border-white shadow-xl rounded-full flex items-center justify-center text-xl md:text-3xl font-bold text-blue-600 mx-auto mb-4 md:mb-6 z-10 relative">
                    {step.num}
                  </div>
                  <h4 className="text-base md:text-xl font-bold text-slate-900 mb-1 md:mb-2">{step.title}</h4>
                  <p className="text-xs md:text-sm text-slate-500">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-16 md:py-24 bg-blue-900 text-center px-4 relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10 mix-blend-overlay"></div>
          <div className="relative z-10 max-w-3xl mx-auto">
            <ShoppingCart className="w-12 h-12 md:w-16 md:h-16 text-sky-400 mx-auto mb-4 md:mb-6" />
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4 md:mb-6">Ready to upgrade your campus life?</h2>
            <Link href="/products">
              <button className="w-full sm:w-auto bg-white text-blue-900 hover:bg-blue-50 px-8 md:px-10 py-4 md:py-5 rounded-2xl font-bold text-lg md:text-xl transition-all transform hover:scale-105 shadow-2xl flex items-center justify-center gap-2 mx-auto">
                Browse Products <ArrowRight className="w-5 h-5 md:w-6 md:h-6" />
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