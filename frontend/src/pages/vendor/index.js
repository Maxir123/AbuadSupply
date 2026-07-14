import React from 'react';
import Head from 'next/head';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import Link from 'next/link';
import { 
  Store, TrendingUp, ShieldCheck, CreditCard, 
  Megaphone, Gem, CheckCircle2, ArrowRight, Zap 
} from 'lucide-react';

// Enhanced Badge component with variants
const Badge = ({ children, className, variant = 'default' }) => {
  const base = "inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide transition-all";
  const variants = {
    default: "bg-white/20 text-white ring-1 ring-white/30 backdrop-blur-sm",
    outline: "border border-current bg-transparent",
  };
  return <span className={`${base} ${variants[variant]} ${className}`}>{children}</span>;
};

const VendorLandingPage = () => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Head>
        <title>Sell on AbuadSupply - Grow your business</title>
        <meta name="description" content="Become a vendor on AbuadSupply and reach thousands of students instantly." />
      </Head>

      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-indigo-900 via-indigo-800 to-purple-900 text-white pt-16 pb-20 md:pt-24 md:pb-32">
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay"></div>
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob"></div>
          <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob animation-delay-2000"></div>
          
          <div className="container mx-auto px-4 relative z-10 text-center">
            <Badge className="mb-6 text-sm">
              ✨ Join 500+ successful vendors
            </Badge>
            <h1 className="text-4xl sm:text-5xl md:text-7xl font-extrabold tracking-tight mb-6 bg-clip-text text-transparent bg-gradient-to-r from-white to-indigo-200">
              Turn your hustle <br className="hidden sm:block"/> into a business.
            </h1>
            <p className="text-lg md:text-2xl text-indigo-100 max-w-2xl mx-auto mb-10 font-medium">
              Get instant access to thousands of students, manage your shop seamlessly, and withdraw earnings directly to your bank account.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/vendor/register" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto bg-white text-indigo-900 hover:bg-indigo-50 px-8 py-4 rounded-xl font-bold text-lg transition-all transform hover:scale-105 shadow-[0_0_40px_rgba(255,255,255,0.3)] flex items-center justify-center gap-2 group">
                  Start Selling Today 
                  <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                </button>
              </Link>
              <Link href="#pricing" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto bg-indigo-800/50 hover:bg-indigo-800 border border-indigo-400/30 text-white px-8 py-4 rounded-xl font-bold text-lg transition-all backdrop-blur-md flex items-center justify-center">
                  View Registration Types
                </button>
              </Link>
            </div>
          </div>
        </section>

        {/* Why Sell With Us */}
        <section className="py-16 md:py-24 bg-white">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12 md:mb-16">
              <h2 className="text-2xl md:text-4xl font-bold text-slate-900 mb-4">Everything you need to succeed</h2>
              <p className="text-base md:text-lg text-slate-600 max-w-2xl mx-auto">We provide the tools, you provide the products. It&apos;s a match made in heaven.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 max-w-6xl mx-auto">
              {[
                {
                  icon: <TrendingUp className="w-8 h-8 text-emerald-500" />,
                  title: "Massive Audience",
                  desc: "Reach over 15,000 active students eager to buy food, gadgets, fashion, and services directly on campus.",
                  bg: "bg-emerald-50",
                  border: "border-emerald-100"
                },
                {
                  icon: <ShieldCheck className="w-8 h-8 text-blue-500" />,
                  title: "Secure Payments",
                  desc: "Never worry about fake transfers again. We handle the payments securely, you just fulfill the order.",
                  bg: "bg-blue-50",
                  border: "border-blue-100"
                },
                {
                  icon: <Store className="w-8 h-8 text-purple-500" />,
                  title: "Your Own Storefront",
                  desc: "Get a dedicated profile for your brand. Manage inventory, process orders, and track sales analytics.",
                  bg: "bg-purple-50",
                  border: "border-purple-100"
                }
              ].map((feature, idx) => (
                <div key={idx} className={`p-6 md:p-8 rounded-3xl border ${feature.border} bg-white hover:shadow-xl transition-all duration-300 group hover:-translate-y-1 hover:shadow-indigo-100/50`}>
                  <div className={`w-14 h-14 md:w-16 md:h-16 rounded-2xl ${feature.bg} flex items-center justify-center mb-4 md:mb-6 group-hover:scale-110 transition-transform`}>
                    {feature.icon}
                  </div>
                  <h3 className="text-lg md:text-xl font-bold text-slate-900 mb-2 md:mb-3">{feature.title}</h3>
                  <p className="text-sm md:text-base text-slate-600 leading-relaxed">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Ads and Subscriptions Split */}
        <section className="py-16 md:py-24 bg-slate-50 border-y border-slate-200">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 md:gap-16 max-w-6xl mx-auto items-start">
              
              {/* Promotions */}
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-100 text-orange-700 font-medium text-sm mb-6">
                  <Megaphone className="w-4 h-4" /> Marketing Tools
                </div>
                <h2 className="text-2xl md:text-4xl font-bold text-slate-900 mb-4 md:mb-6">Boost your products to the top.</h2>
                <p className="text-base md:text-lg text-slate-600 mb-6 md:mb-8 leading-relaxed">
                  Got a new product drop or a massive restock? Use our <strong className="text-slate-900">Product Promotions</strong> feature to place your items at the very top of search results and homepage categories.
                </p>
                <ul className="space-y-3 md:space-y-4 mb-6 md:mb-8">
                  {['Pay a small fee per promoted product', 'Get up to 10x more views instantly', 'Target specific categories', 'Track promotion performance'].map((item, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-orange-500 shrink-0" />
                      <span className="text-sm md:text-base text-slate-700 font-medium">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Subscriptions */}
              <div className="bg-white p-6 md:p-12 rounded-3xl shadow-xl border border-slate-100 relative overflow-hidden hover:shadow-2xl transition-shadow">
                <div className="hidden md:block absolute top-0 right-0 p-8 opacity-5">
                  <Gem className="w-64 h-64" />
                </div>
                <div className="relative z-10">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-100 text-violet-700 font-medium text-sm mb-6">
                    <Gem className="w-4 h-4" /> Vendor Subscriptions
                  </div>
                  <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4 md:mb-6">Unlock pro seller features.</h2>
                  <p className="text-sm md:text-base text-slate-600 mb-6 md:mb-8 leading-relaxed">
                    While basic selling is available to everyone, power-sellers can upgrade their subscription plan to supercharge their store.
                  </p>
                  
                  <div className="space-y-3 md:space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 md:p-4 rounded-xl bg-slate-50 border border-slate-100 gap-2 hover:bg-slate-100 transition-colors">
                      <div>
                        <div className="font-bold text-slate-900">Free</div>
                        <div className="text-xs md:text-sm text-slate-500">Basic analytics, standard limits</div>
                      </div>
                      <div className="font-bold text-slate-400">₦0</div>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 md:p-4 rounded-xl bg-violet-50 border border-violet-100 ring-1 ring-violet-200 gap-2 hover:ring-violet-400 transition-all">
                      <div>
                        <div className="font-bold text-violet-900 flex items-center gap-2">
                          Premium <Badge variant="outline" className="bg-violet-600 text-white border-none text-[10px] px-2 py-0.5">POPULAR</Badge>
                        </div>
                        <div className="text-xs md:text-sm text-violet-700">Advanced analytics, zero limits, premium badge</div>
                      </div>
                      <div className="font-bold text-violet-900">₦3,500<span className="text-xs font-normal opacity-70">/mo</span></div>
                    </div>
                  </div>
                  <p className="text-xs md:text-sm text-slate-500 mt-4 md:mt-6 italic">* Other tiers (Starter, Growth, Business) also available.</p>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* Registration Pricing */}
        <section id="pricing" className="py-16 md:py-24 bg-white">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12 md:mb-16">
              <h2 className="text-2xl md:text-4xl font-bold text-slate-900 mb-4">Simple, transparent registration.</h2>
              <p className="text-sm md:text-lg text-slate-600 max-w-2xl mx-auto">Pay a one-time verification fee to set up your shop. We use this to manually verify identities and keep the marketplace safe.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 max-w-4xl mx-auto">
              
              {/* Student */}
              <div className="bg-white rounded-3xl p-6 md:p-8 border-2 border-indigo-100 hover:border-indigo-500 transition-colors shadow-lg hover:shadow-indigo-100/50 flex flex-col">
                <div className="mb-4 md:mb-6">
                  <h3 className="text-xl md:text-2xl font-bold text-slate-900">ABUAD Student</h3>
                  <p className="text-sm md:text-base text-slate-500 mt-1 md:mt-2">For currently enrolled students at ABUAD.</p>
                </div>
                <div className="mb-6 md:mb-8">
                  <span className="text-4xl md:text-5xl font-extrabold text-slate-900">₦5,000</span>
                  <span className="text-slate-500 font-medium"> / one-time</span>
                </div>
                <ul className="space-y-3 md:space-y-4 mb-6 md:mb-8 flex-1">
                  {['Valid University ID Card required', 'Must provide Matriculation Number', 'Fast-tracked approval process', 'Access to student-only promotions'].map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm md:text-base text-slate-600">
                      <CheckCircle2 className="w-5 h-5 text-indigo-500 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/vendor/register">
                  <button className="w-full bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold py-3 md:py-4 rounded-xl transition-colors text-sm md:text-base hover:shadow-md">
                    Register as Student
                  </button>
                </Link>
              </div>

              {/* External */}
              <div className="bg-slate-900 rounded-3xl p-6 md:p-8 border-2 border-slate-900 shadow-xl flex flex-col text-white relative overflow-hidden">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
                  <span className="bg-gradient-to-r from-amber-400 to-orange-500 text-white text-xs md:text-sm font-bold px-3 md:px-4 py-1 rounded-full shadow-lg whitespace-nowrap">
                    FOR BUSINESSES
                  </span>
                </div>
                <div className="mb-4 md:mb-6 mt-4 md:mt-6">
                  <h3 className="text-xl md:text-2xl font-bold text-white">External Vendor</h3>
                  <p className="text-sm md:text-base text-slate-400 mt-1 md:mt-2">For outside businesses and brands.</p>
                </div>
                <div className="mb-6 md:mb-8">
                  <span className="text-4xl md:text-5xl font-extrabold text-white">₦15,000</span>
                  <span className="text-slate-400 font-medium"> / one-time</span>
                </div>
                <ul className="space-y-3 md:space-y-4 mb-6 md:mb-8 flex-1">
                  {['Business CAC Registration required', 'Guarantor details required', 'Access to the entire student body', 'Premium brand positioning'].map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm md:text-base text-slate-300">
                      <CheckCircle2 className="w-5 h-5 text-amber-500 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/vendor/register">
                  <button className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold py-3 md:py-4 rounded-xl transition-all shadow-[0_0_20px_rgba(245,158,11,0.3)] text-sm md:text-base hover:shadow-[0_0_30px_rgba(245,158,11,0.5)]">
                    Register as Business
                  </button>
                </Link>
              </div>

            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-16 md:py-24 bg-indigo-900 text-center px-4 relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10 mix-blend-overlay"></div>
          <div className="relative z-10 max-w-3xl mx-auto">
            <Zap className="w-12 h-12 md:w-16 md:h-16 text-amber-400 mx-auto mb-4 md:mb-6" />
            <h2 className="text-3xl md:text-5xl font-bold text-white mb-4 md:mb-6">Ready to make money?</h2>
            <p className="text-base md:text-xl text-indigo-200 mb-8 md:mb-10">Join hundreds of vendors who are already making thousands daily on AbuadSupply.</p>
            <Link href="/vendor/register">
              <button className="w-full sm:w-auto bg-white text-indigo-900 hover:bg-indigo-50 px-8 md:px-10 py-4 md:py-5 rounded-2xl font-bold text-lg md:text-xl transition-all transform hover:scale-105 shadow-2xl flex items-center justify-center gap-2 mx-auto group">
                Create your shop now 
                <ArrowRight className="w-5 h-5 md:w-6 md:h-6 transition-transform group-hover:translate-x-1" />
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