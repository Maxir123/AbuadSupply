import React from 'react';
import Head from 'next/head';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import Link from 'next/link';
import { 
  Store, TrendingUp, ShieldCheck, 
  Megaphone, Gem, CheckCircle2, ArrowRight, Zap,
  PackageCheck, Clock, Wallet, Percent
} from 'lucide-react';

const Badge = ({ children }) => (
  <span className="inline-flex items-center justify-center px-2 md:px-1.5 py-0.5 rounded-full text-[7px] sm:text-[9px] font-semibold uppercase bg-white/20 text-white ring-1 ring-white/30 backdrop-blur-sm">
    {children}
  </span>
);

const VendorLandingPage = () => {
  return (
    <div className="min-h-dvh bg-slate-50 flex flex-col">
      <Head>
        <title>Sell on AbuadSupply</title>
        <meta name="description" content="Become a vendor on AbuadSupply and reach thousands of students instantly." />
      </Head>

      <Header />

      <main className="flex-1">
        {/* ── Hero – absolute minimum ── */}
        <section className="relative overflow-hidden bg-gradient-to-br from-indigo-900 via-indigo-800 to-purple-900 text-white pt-6 pb-10 sm:pt-10 sm:pb-14 md:pt-16 md:pb-24">
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay" />
          <div className="container mx-auto px-3 relative z-10 text-center">
            <Badge>✨ 500+ vendors</Badge>
            <h1 className="text-lg sm:text-2xl md:text-4xl lg:text-5xl font-extrabold tracking-tight mt-2 sm:mt-4 bg-clip-text text-transparent bg-gradient-to-r from-white to-indigo-200 leading-tight">
              Turn your hustle <br className="hidden sm:block"/> into a business.
            </h1>
            <p className="text-[10px] sm:text-sm md:text-lg text-indigo-100 max-w-2xl mx-auto mt-1.5 sm:mt-3 font-medium">
              Reach students, manage shop, withdraw earnings.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-3 mt-3 sm:mt-5">
              <Link href="/vendor/register" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto bg-white text-indigo-900 hover:bg-indigo-50 px-3.5 sm:px-6 py-1.5 md:py-1.5 sm:py-2.5 rounded-xl font-bold text-[10px] sm:text-sm transition hover:scale-105 shadow-lg flex items-center justify-center gap-1 group">
                  Start Selling <ArrowRight className="w-2.5 h-2.5 sm:w-4 sm:h-4 transition-transform group-hover:translate-x-1" />
                </button>
              </Link>
              <Link href="#pricing" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto bg-indigo-800/50 hover:bg-indigo-800 border border-indigo-400/30 text-white px-3.5 sm:px-6 py-1.5 md:py-1.5 sm:py-2.5 rounded-xl font-bold text-[10px] sm:text-sm transition backdrop-blur-md">
                  Pricing
                </button>
              </Link>
            </div>
          </div>
        </section>

        {/* ── Why Sell – minimal ── */}
        <section className="py-4 sm:py-8 md:py-12 bg-white">
          <div className="container mx-auto px-3">
            <div className="text-center mb-3 sm:mb-6">
              <h2 className="text-sm sm:text-lg md:text-2xl font-bold text-slate-900">Everything you need</h2>
              <p className="text-[10px] sm:text-sm text-slate-600">Tools, audience, secure payments.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-4 max-w-6xl mx-auto">
              {[
                { icon: <TrendingUp className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-5 sm:h-5 text-emerald-500" />, title: "Massive Audience", desc: "15,000+ active students", bg: "bg-emerald-50" },
                { icon: <ShieldCheck className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-5 sm:h-5 text-blue-500" />, title: "Secure Payments", desc: "We handle payments", bg: "bg-blue-50" },
                { icon: <Store className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-5 sm:h-5 text-purple-500" />, title: "Your Storefront", desc: "Manage inventory & orders", bg: "bg-purple-50" }
              ].map((f, i) => (
                <div key={i} className={`p-2.5 sm:p-4 rounded-xl border border-slate-100 bg-white hover:shadow-sm transition`}>
                  <div className={`w-7 h-7 sm:w-10 sm:h-10 rounded-lg ${f.bg} flex items-center justify-center mb-1.5 sm:mb-2`}>
                    {f.icon}
                  </div>
                  <h3 className="text-sm md:text-xs sm:text-sm font-bold text-slate-900">{f.title}</h3>
                  <p className="text-[9px] sm:text-xs text-slate-600">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Ads & Subscriptions – tight ── */}
        <section className="py-4 sm:py-8 md:py-12 bg-slate-50 border-y border-slate-200">
          <div className="container mx-auto px-3">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-8 max-w-6xl mx-auto">
              {/* Promotions */}
              <div>
                <div className="inline-flex items-center gap-1 px-2 md:px-1.5 py-0.5 rounded-full bg-orange-100 text-orange-700 font-medium text-[7px] sm:text-[10px] mb-1.5 sm:mb-3">
                  <Megaphone className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5" /> Marketing
                </div>
                <h2 className="text-sm sm:text-lg md:text-2xl font-bold text-slate-900">Boost products to the top.</h2>
                <p className="text-[10px] sm:text-sm text-slate-600 my-1.5 sm:my-3 leading-relaxed">
                  Place items at top of search results with <strong className="text-slate-900">Product Promotions</strong>.
                </p>
                <ul className="space-y-1 sm:space-y-2">
                  {['Pay small fee per product', '10x more views', 'Target categories', 'Track performance'].map((item, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4 text-orange-500 shrink-0 mt-0.5" />
                      <span className="text-[9px] sm:text-sm text-slate-700">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Subscriptions */}
              <div className="bg-white p-3.5 sm:p-5 md:p-8 rounded-2xl shadow-xl border border-slate-100 relative overflow-hidden">
                <div className="hidden md:block absolute top-0 right-0 p-4 opacity-5">
                  <Gem className="w-32 h-32" />
                </div>
                <div className="relative z-10">
                  <div className="inline-flex items-center gap-1 px-2 md:px-1.5 py-0.5 rounded-full bg-violet-100 text-violet-700 font-medium text-[7px] sm:text-[10px] mb-1.5 sm:mb-3">
                    <Gem className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5" /> Subscriptions
                  </div>
                  <h2 className="text-sm sm:text-lg md:text-2xl font-bold text-slate-900">Unlock pro features.</h2>
                  <p className="text-[10px] sm:text-sm text-slate-600 my-1.5 sm:my-3">Power-sellers can upgrade their store.</p>
                  <div className="space-y-1.5 sm:space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between p-2 sm:p-3.5 rounded-xl bg-slate-50 border border-slate-100 gap-0.5">
                      <div><div className="font-bold text-slate-900 text-sm md:text-xs sm:text-sm">Free</div><div className="text-[7px] sm:text-xs text-slate-500">Basic analytics</div></div>
                      <div className="font-bold text-slate-400 text-sm md:text-xs sm:text-sm">₦0</div>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between p-2 sm:p-3.5 rounded-xl bg-violet-50 border border-violet-100 ring-1 ring-violet-200 gap-0.5">
                      <div>
                        <div className="font-bold text-violet-900 flex items-center gap-1 text-sm md:text-xs sm:text-sm">
                          Premium <span className="bg-violet-600 text-white text-[6px] sm:text-[8px] px-2 md:px-1 py-0.5 rounded-full">POPULAR</span>
                        </div>
                        <div className="text-[7px] sm:text-xs text-violet-700">Zero limits, premium badge</div>
                      </div>
                      <div className="font-bold text-violet-900 text-sm md:text-xs sm:text-sm">₦3,500<span className="text-[7px] sm:text-[10px] font-normal opacity-70">/mo</span></div>
                    </div>
                  </div>
                  <p className="text-[7px] sm:text-xs text-slate-500 mt-1.5 sm:mt-3 italic">* Starter, Growth, Business tiers also available.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Payouts & Commission – how vendors get paid ── */}
        <section className="py-4 sm:py-8 md:py-12 bg-white">
          <div className="container mx-auto px-3">
            <div className="text-center mb-3 sm:mb-6">
              <h2 className="text-sm sm:text-lg md:text-2xl font-bold text-slate-900">Getting paid, made simple.</h2>
              <p className="text-[10px] sm:text-sm text-slate-600">Transparent commission, no surprises.</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4 max-w-6xl mx-auto">
              {[
                { icon: <PackageCheck className="w-5 h-5 sm:w-5 sm:h-5 text-emerald-500" />, title: "Order Delivered", desc: "Funds move to your wallet once the customer confirms delivery.", bg: "bg-emerald-50" },
                { icon: <Clock className="w-5 h-5 sm:w-5 sm:h-5 text-amber-500" />, title: "Short Protection Hold", desc: "A brief hold safeguards both you and the buyer before release.", bg: "bg-amber-50" },
                { icon: <Wallet className="w-5 h-5 sm:w-5 sm:h-5 text-blue-500" />, title: "Weekly Withdrawals", desc: "Request a payout once a week, straight to your bank account.", bg: "bg-blue-50" },
                { icon: <Percent className="w-5 h-5 sm:w-5 sm:h-5 text-violet-500" />, title: "Low Commission", desc: "A small commission per sale — no listing fees, no hidden charges.", bg: "bg-violet-50" }
              ].map((f, i) => (
                <div key={i} className="p-2.5 sm:p-4 rounded-xl border border-slate-100 bg-white hover:shadow-sm transition">
                  <div className={`w-7 h-7 sm:w-10 sm:h-10 rounded-lg ${f.bg} flex items-center justify-center mb-1.5 sm:mb-2`}>
                    {f.icon}
                  </div>
                  <h3 className="text-sm md:text-xs sm:text-sm font-bold text-slate-900">{f.title}</h3>
                  <p className="text-[9px] sm:text-xs text-slate-600">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Pricing – ultra tight ── */}
        <section id="pricing" className="py-4 sm:py-8 md:py-12 bg-white">
          <div className="container mx-auto px-3">
            <div className="text-center mb-3 sm:mb-6">
              <h2 className="text-sm sm:text-lg md:text-2xl font-bold text-slate-900">Simple registration.</h2>
              <p className="text-[10px] sm:text-sm text-slate-600">Start selling today.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-5 max-w-4xl mx-auto">
              {/* Student */}
              <div className="bg-white rounded-2xl p-3.5 sm:p-5 border-2 border-indigo-100 hover:border-indigo-500 transition shadow-lg flex flex-col">
                <h3 className="text-sm sm:text-lg font-bold text-slate-900">ABUAD Student</h3>
                <p className="text-[9px] sm:text-sm text-slate-500">For enrolled students.</p>
                <div className="my-1.5 sm:my-3">
                  <span className="text-2xl sm:text-3xl font-extrabold text-slate-900">Free</span>
                </div>
                <ul className="space-y-1 sm:space-y-2 mb-3 sm:mb-4 flex-1">
                  {['Valid University ID', 'Matriculation Number', 'Fast-track approval', 'Student promos'].map((item, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-[9px] sm:text-sm text-slate-600">
                      <CheckCircle2 className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4 text-indigo-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/vendor/register">
                  <button className="w-full bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold py-1.5 md:py-1.5 sm:py-2.5 rounded-xl transition text-[10px] sm:text-sm">
                    Register as Student
                  </button>
                </Link>
              </div>

              {/* External */}
              <div className="bg-slate-900 rounded-2xl p-3.5 sm:p-5 border-2 border-slate-900 shadow-xl flex flex-col text-white relative overflow-hidden">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
                  <span className="bg-gradient-to-r from-amber-400 to-orange-500 text-white text-[6px] sm:text-[10px] font-bold px-2 md:px-1.5 sm:px-3 py-0.5 rounded-full shadow-lg whitespace-nowrap">BUSINESSES</span>
                </div>
                <div className="mt-1.5 sm:mt-3 mb-0.5 sm:mb-1">
                  <h3 className="text-sm sm:text-lg font-bold text-white">External Vendor</h3>
                  <p className="text-[9px] sm:text-sm text-slate-400">For businesses & brands.</p>
                </div>
                <div className="my-1.5 sm:my-3">
                  <span className="text-2xl sm:text-3xl font-extrabold text-white">Free</span>
                </div>
                <ul className="space-y-1 sm:space-y-2 mb-3 sm:mb-4 flex-1">
                  {['CAC Registration', 'Guarantor details', 'Full student access', 'Premium positioning'].map((item, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-[9px] sm:text-sm text-slate-300">
                      <CheckCircle2 className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/vendor/register">
                  <button className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold py-1.5 md:py-1.5 sm:py-2.5 rounded-xl transition text-[10px] sm:text-sm shadow-lg">
                    Register as Business
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── Final CTA – absolute minimum ── */}
        <section className="py-4 sm:py-8 md:py-12 bg-indigo-900 text-center px-3 relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10 mix-blend-overlay" />
          <div className="relative z-10 max-w-3xl mx-auto">
            <Zap className="w-6 h-6 sm:w-8 sm:h-8 md:w-12 md:h-12 text-amber-400 mx-auto mb-1.5 sm:mb-3" />
            <h2 className="text-base sm:text-xl md:text-3xl font-bold text-white mb-1.5 sm:mb-3">Ready to make money?</h2>
            <p className="text-[10px] sm:text-sm md:text-lg text-indigo-200 mb-3 sm:mb-5">Join 500+ vendors already earning.</p>
            <Link href="/vendor/register">
              <button className="w-full sm:w-auto bg-white text-indigo-900 hover:bg-indigo-50 px-4 sm:px-7 py-2 sm:py-3.5 rounded-xl font-bold text-sm sm:text-base transition hover:scale-105 shadow-2xl flex items-center justify-center gap-2 mx-auto group">
                Create shop <ArrowRight className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 transition-transform group-hover:translate-x-1" />
              </button>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default VendorLandingPage;