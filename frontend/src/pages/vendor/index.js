import React from 'react';
import Head from 'next/head';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import Link from 'next/link';
import {
  Store,
  ShieldCheck,
  TrendingUp,
  Megaphone,
  Gem,
  CheckCircle2,
  ArrowRight,
  Zap,
  PackageCheck,
  Clock,
  Wallet,
  Percent,
  CreditCard,
  Truck,
  RotateCcw,
  Star,
  BarChart3,
  BadgeCheck,
  AlertTriangle,
  HelpCircle,
  FileText,
  UserCheck,
  ShoppingBag,
  Banknote,
  Lock,
  Users,
  Search,
  Crown,
  Smartphone,
  CircleDollarSign,
  CalendarDays,
  XCircle,
  BookOpen,
  Scale,
} from 'lucide-react';

const Badge = ({ children }) => (
  <span className="inline-flex items-center justify-center px-2.5 md:px-3 py-1 rounded-full text-[8px] sm:text-[10px] md:text-xs font-semibold uppercase tracking-wide bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-sm">
    {children}
  </span>
);

const SectionHeading = ({
  eyebrow,
  title,
  description,
}) => (
  <div className="text-center max-w-3xl mx-auto mb-6 sm:mb-8 md:mb-12">
    {eyebrow && (
      <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-emerald-600 mb-2">
        {eyebrow}
      </div>
    )}
    <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
      {title}
    </h2>
    {description && (
      <p className="text-[10px] sm:text-sm md:text-base text-slate-600 mt-2 sm:mt-3 leading-relaxed">
        {description}
      </p>
    )}
  </div>
);

const InfoCard = ({
  icon,
  title,
  children,
  className = '',
}) => (
  <div
    className={`rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 md:p-6 shadow-sm hover:shadow-md transition ${className}`}
  >
    <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-slate-100 flex items-center justify-center mb-3 md:mb-4">
      {icon}
    </div>
    <h3 className="font-bold text-slate-900 text-sm sm:text-base md:text-lg">
      {title}
    </h3>
    <div className="text-[10px] sm:text-xs md:text-sm text-slate-600 mt-2 leading-relaxed">
      {children}
    </div>
  </div>
);

const Rule = ({ children }) => (
  <li className="flex items-start gap-2.5 text-[10px] sm:text-xs md:text-sm text-slate-700">
    <CheckCircle2 className="w-4 h-4 md:w-5 md:h-5 text-emerald-500 shrink-0 mt-0.5" />
    <span>{children}</span>
  </li>
);

const VendorLandingPage = () => {
  return (
    <div className="min-h-dvh bg-slate-50 flex flex-col">
      <Head>
        <title>Sell on Abuad Supply | Vendor Information Center</title>
        <meta
          name="description"
          content="Everything you need to know about becoming, operating, and growing as a vendor on Abuad Supply."
        />
      </Head>

      <Header />

      <main className="flex-1">

        {/* =========================================================
            HERO
        ========================================================== */}
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-900 text-white">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,_rgba(16,185,129,0.35),_transparent_35%)]" />
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_bottom_left,_rgba(249,115,22,0.35),_transparent_30%)]" />

          <div className="container mx-auto px-4 relative z-10 text-center py-10 sm:py-14 md:py-20">
            <Badge>Abuad Supply Vendor Center</Badge>

            <h1 className="text-3xl sm:text-4xl md:text-6xl font-extrabold tracking-tight mt-4 leading-tight">
              Everything you need to know
              <br className="hidden sm:block" />
              about selling on Abuad Supply.
            </h1>

            <p className="text-xs sm:text-sm md:text-lg text-emerald-100 max-w-3xl mx-auto mt-4 leading-relaxed">
              From registration and verification to commissions, subscriptions,
              orders, delivery, payouts, customer service and growing your
              storefront — this is your complete vendor guide.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 mt-6">
              <Link href="/vendor/register" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto bg-white text-slate-950 hover:bg-emerald-50 px-6 md:px-8 py-3 md:py-3.5 rounded-xl font-bold text-sm md:text-base transition hover:scale-[1.02] shadow-lg flex items-center justify-center gap-2">
                  Become a Vendor
                  <ArrowRight className="w-4 h-4 md:w-5 md:h-5" />
                </button>
              </Link>

              <Link href="#vendor-fees" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto bg-white/10 hover:bg-white/15 border border-white/20 text-white px-6 md:px-8 py-3 md:py-3.5 rounded-xl font-bold text-sm md:text-base transition backdrop-blur">
                  View Vendor Fees
                </button>
              </Link>
            </div>

            <div className="flex flex-wrap justify-center gap-2 mt-6">
              {[
                'Verified Vendors',
                'Paystack Payments',
                'Vendor Dashboard',
                'Campus Delivery',
                'Vendor Wallet',
              ].map((item) => (
                <span
                  key={item}
                  className="text-[8px] sm:text-[10px] md:text-xs px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-slate-200"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================
            IMPORTANT NOTICE
        ========================================================== */}
        <section className="bg-amber-50 border-b border-amber-200">
          <div className="container mx-auto px-4 py-4 sm:py-5">
            <div className="max-w-5xl mx-auto flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-amber-900 text-xs sm:text-sm">
                  Important vendor information
                </h3>
                <p className="text-[10px] sm:text-xs md:text-sm text-amber-800 mt-1 leading-relaxed">
                  Vendor fees, commission rates, subscription plans, promotional
                  prices and operational policies may be updated by Abuad Supply.
                  The amount applicable to your account is always the amount
                  displayed in your vendor dashboard, registration/payment screen,
                  or applicable vendor notice at the time of the transaction.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            WHAT IS ABUAD SUPPLY?
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-white">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Start here"
              title="What is a vendor on Abuad Supply?"
              description="Abuad Supply is a marketplace where approved vendors can list products and services for customers within the ABUAD community and beyond, while Abuad Supply handles the marketplace infrastructure around discovery, checkout, orders and vendor management."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 max-w-6xl mx-auto">
              <InfoCard
                icon={<Store className="w-5 h-5 text-emerald-600" />}
                title="Your Store"
              >
                Create and manage your own vendor storefront, listings,
                inventory, product information and business details.
              </InfoCard>

              <InfoCard
                icon={<Users className="w-5 h-5 text-blue-600" />}
                title="Your Customers"
              >
                Reach customers shopping for electronics, fashion, campus
                essentials, home items, lifestyle products and more.
              </InfoCard>

              <InfoCard
                icon={<CreditCard className="w-5 h-5 text-violet-600" />}
                title="Secure Checkout"
              >
                Customers can pay through supported Abuad Supply payment
                methods, including Paystack where enabled.
              </InfoCard>

              <InfoCard
                icon={<BarChart3 className="w-5 h-5 text-orange-600" />}
                title="Grow Your Business"
              >
                Use promotions, better listings, good service, subscriptions
                and strong reviews to grow your visibility and sales.
              </InfoCard>
            </div>
          </div>
        </section>

        {/* =========================================================
            VENDOR TYPES
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-slate-50 border-y border-slate-200">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Who can sell?"
              title="Choose the vendor type that applies to you."
              description="Abuad Supply supports both members of the ABUAD community and outside businesses that meet the marketplace's verification and approval requirements."
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 max-w-5xl mx-auto">
              {/* Student */}
              <div className="rounded-3xl bg-white border-2 border-emerald-100 p-5 sm:p-6 md:p-8 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center">
                    <UserCheck className="w-6 h-6 text-emerald-600" />
                  </div>

                  <div>
                    <h3 className="font-extrabold text-slate-900 text-lg md:text-2xl">
                      ABUAD Student Vendor
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500">
                      For currently enrolled ABUAD students.
                    </p>
                  </div>
                </div>

                <ul className="mt-5 space-y-2.5">
                  <Rule>Provide the required student information.</Rule>
                  <Rule>Provide a valid school identification document when requested.</Rule>
                  <Rule>Provide your matriculation details where required.</Rule>
                  <Rule>Complete vendor verification and admin approval.</Rule>
                  <Rule>Keep your account information accurate and current.</Rule>
                </ul>
              </div>

              {/* External */}
              <div className="rounded-3xl bg-slate-950 border-2 border-slate-900 p-5 sm:p-6 md:p-8 shadow-sm text-white">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
                    <Building2Icon />
                  </div>

                  <div>
                    <h3 className="font-extrabold text-white text-lg md:text-2xl">
                      External Vendor
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-400">
                      For businesses, brands and approved outside sellers.
                    </p>
                  </div>
                </div>

                <ul className="mt-5 space-y-2.5">
                  <DarkRule>Provide the required business information.</DarkRule>
                  <DarkRule>Provide business verification documents when required.</DarkRule>
                  <DarkRule>Complete all required trust and safety checks.</DarkRule>
                  <DarkRule>Receive approval before marketplace selling access is activated.</DarkRule>
                  <DarkRule>Maintain accurate contact and business information.</DarkRule>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            REGISTRATION PROCESS
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-white">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Step by step"
              title="How vendor registration works"
              description="Registering does not automatically mean your store can start selling. Your application must pass the required approval process."
            />

            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 max-w-6xl mx-auto">
              {[
                ['01', 'Create Account', 'Create or access your Abuad Supply account.'],
                ['02', 'Choose Vendor Type', 'Select Student or External Vendor.'],
                ['03', 'Submit Details', 'Complete your vendor information and required documents.'],
                ['04', 'Admin Review', 'Your information is reviewed by Abuad Supply.'],
                ['05', 'Start Selling', 'After approval and activation, create and manage listings.'],
              ].map(([num, title, desc]) => (
                <div
                  key={num}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="text-xs font-extrabold text-emerald-600">
                    {num}
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm mt-1">
                    {title}
                  </h3>
                  <p className="text-[10px] sm:text-xs text-slate-600 mt-2 leading-relaxed">
                    {desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="max-w-4xl mx-auto mt-7 rounded-2xl border border-blue-200 bg-blue-50 p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-blue-900 text-sm">
                    Approval matters
                  </h3>
                  <p className="text-[10px] sm:text-xs md:text-sm text-blue-800 mt-1 leading-relaxed">
                    Do not assume that completing the registration form means
                    you are approved to sell. Abuad Supply may review your
                    identity, business information, school information,
                    documents and marketplace activity before granting or
                    continuing selling access.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            FEES
        ========================================================== */}
      <section id="vendor-fees" className="py-10 sm:py-14 md:py-20 bg-slate-950 text-white">
        <div className="container mx-auto px-4">
          <SectionHeading
            eyebrow="Money matters"
            title="Vendor fees and subscription"
            description="Applying to become a vendor on Abuad Supply is completely free for both student and external vendors. Subscriptions are optional and are designed to provide additional visibility, lower applicable commissions, ranking benefits, promotional opportunities, and extra features."
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-6xl mx-auto">
            {/* Student Vendor Application */}
            <div className="rounded-3xl bg-white/5 border border-white/10 p-5 md:p-7">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-emerald-300 font-bold uppercase tracking-wider">
                    Student Vendor
                  </p>
                  <h3 className="text-xl md:text-2xl font-extrabold mt-1">
                    Application — Free
                  </h3>
                </div>

                <Wallet className="w-7 h-7 text-emerald-400" />
              </div>

              <p className="text-[10px] sm:text-xs md:text-sm text-slate-300 mt-4 leading-relaxed">
                Student vendors can apply to become vendors on Abuad Supply
                completely free of charge. There is no application or
                onboarding fee for submitting a student vendor application.
              </p>

              <div className="mt-5 space-y-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-200">
                  <span className="text-emerald-400">✓</span>
                  Free vendor application
                </div>

                <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-200">
                  <span className="text-emerald-400">✓</span>
                  No mandatory subscription
                </div>

                <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-200">
                  <span className="text-emerald-400">✓</span>
                  Sell without a paid plan
                </div>
              </div>
            </div>

            {/* External Vendor Application */}
            <div className="rounded-3xl bg-white/5 border border-white/10 p-5 md:p-7">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-orange-300 font-bold uppercase tracking-wider">
                    External Vendor
                  </p>
                  <h3 className="text-xl md:text-2xl font-extrabold mt-1">
                    Application — Free
                  </h3>
                </div>

                <Building2Icon className="w-7 h-7 text-orange-400" />
              </div>

              <p className="text-[10px] sm:text-xs md:text-sm text-slate-300 mt-4 leading-relaxed">
                External and business vendors can also apply to sell on Abuad
                Supply completely free of charge. Vendor applications are
                reviewed according to Abuad Supply&apos;s vendor approval process.
              </p>

              <div className="mt-5 space-y-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-200">
                  <span className="text-orange-400">✓</span>
                  Free vendor application
                </div>

                <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-200">
                  <span className="text-orange-400">✓</span>
                  No mandatory subscription
                </div>

                <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-200">
                  <span className="text-orange-400">✓</span>
                  Sell without a paid plan
                </div>
              </div>
            </div>

            {/* Optional Subscription */}
            <div className="rounded-3xl bg-emerald-500 p-5 md:p-7 text-slate-950">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider opacity-70">
                    Optional Subscription
                  </p>
                  <h3 className="text-xl md:text-2xl font-extrabold mt-1">
                    ₦5,000 – ₦50,000
                  </h3>
                </div>

                <Gem className="w-7 h-7" />
              </div>

              <p className="text-[10px] sm:text-xs md:text-sm mt-4 leading-relaxed opacity-80">
                Subscriptions are completely optional. Vendors who want
                additional marketplace advantages can choose from plans
                ranging from ₦5,000 to ₦50,000, depending on the selected
                plan and its benefits.
              </p>

              <div className="mt-5 space-y-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  <span>✓</span>
                  Greater product visibility
                </div>

                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  <span>✓</span>
                  Lower applicable commissions
                </div>

                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  <span>✓</span>
                  Additional ranking benefits
                </div>

                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  <span>✓</span>
                  Advertising and promotional opportunities
                </div>

                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  <span>✓</span>
                  Additional vendor features
                </div>
              </div>
            </div>
          </div>

          <div className="max-w-5xl mx-auto mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Application vs Subscription */}
            <div className="rounded-2xl bg-white/5 border border-white/10 p-4 sm:p-5">
              <h3 className="font-bold text-white flex items-center gap-2 text-sm">
                <CircleDollarSign className="w-4 h-4 text-emerald-400" />
                Application is free
              </h3>

              <p className="text-[10px] sm:text-xs md:text-sm text-slate-300 mt-2 leading-relaxed">
                Applying to become a vendor is completely free for both
                student and external vendors. There is no vendor application
                or onboarding payment required to submit an application.
                Approval is subject to Abuad Supply&apos;s vendor requirements
                and review process.
              </p>
            </div>

            {/* Subscription is Optional */}
            <div className="rounded-2xl bg-white/5 border border-white/10 p-4 sm:p-5">
              <h3 className="font-bold text-white flex items-center gap-2 text-sm">
                <CalendarDays className="w-4 h-4 text-amber-400" />
                Subscription is optional
              </h3>

              <p className="text-[10px] sm:text-xs md:text-sm text-slate-300 mt-2 leading-relaxed">
                You do not need a paid subscription to sell on Abuad Supply.
                Vendors can list products and sell using the standard
                marketplace features. Subscriptions are available for vendors
                who want additional visibility, ranking benefits, lower
                applicable commissions, promotional opportunities, and extra
                features.
              </p>
            </div>
          </div>

          {/* Ranking & Visibility */}
          <div className="max-w-5xl mx-auto mt-4 rounded-2xl bg-white/5 border border-white/10 p-4 sm:p-5">
            <h3 className="font-bold text-white flex items-center gap-2 text-sm">
              <Gem className="w-4 h-4 text-emerald-400" />
              Ranking, visibility and advertising
            </h3>

            <p className="text-[10px] sm:text-xs md:text-sm text-slate-300 mt-2 leading-relaxed">
              Subscription plans may provide additional ranking, visibility,
              advertising, and promotional benefits. Abuad Supply may use
              subscription status as one factor within its marketplace
              ranking and promotional systems. A subscription does not
              guarantee a specific ranking position, number of sales, or
              business results.
            </p>
          </div>

          {/* Pricing Notice */}
          <div className="max-w-5xl mx-auto mt-6 rounded-2xl bg-emerald-500/10 border border-emerald-400/20 p-4 sm:p-5">
            <p className="text-[10px] sm:text-xs md:text-sm text-emerald-100 leading-relaxed text-center">
              <span className="font-bold text-white">
                Pricing notice:
              </span>{" "}
              Vendor applications are free for both student and external
              vendors. Optional subscription prices and benefits may change
              as Abuad Supply updates its vendor plans. The price and plan
              information displayed on the active checkout page and vendor
              dashboard is the final information to rely on at the time of
              purchase.
            </p>
          </div>
        </div>
      </section>

        {/* =========================================================
            COMMISSION
        ========================================================== */}
      <section className="py-10 sm:py-14 md:py-20 bg-white">
        <div className="container mx-auto px-4">
          <SectionHeading
            eyebrow="Every sale"
            title="How Abuad Supply commission works"
            description="Commission is separate from your vendor registration or subscription payment."
          />

          <div className="max-w-5xl mx-auto">
            <div className="rounded-3xl border-2 border-violet-100 bg-violet-50 p-5 sm:p-7 md:p-9">
              <div className="flex flex-col md:flex-row gap-5">
                <div className="w-14 h-14 rounded-2xl bg-violet-100 flex items-center justify-center shrink-0">
                  <Percent className="w-7 h-7 text-violet-600" />
                </div>

                <div className="flex-1">
                  <h3 className="font-extrabold text-slate-900 text-lg md:text-2xl">
                    Standard commission is 5% per eligible completed sale.
                  </h3>

                  <p className="text-xs sm:text-sm md:text-base text-slate-600 mt-2 leading-relaxed">
                    Abuad Supply&apos;s standard marketplace commission is{' '}
                    <span className="font-bold text-violet-700">5%</span> on eligible
                    completed sales. Vendors who choose a paid subscription can
                    receive a lower commission rate depending on their active
                    subscription plan, with rates potentially reducing as low as{' '}
                    <span className="font-bold text-emerald-600">0.5%</span>.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
                    <div className="rounded-xl bg-white p-4 border border-violet-100">
                      <p className="font-bold text-slate-900 text-sm">
                        Standard rate
                      </p>
                      <p className="text-xl sm:text-2xl font-extrabold text-violet-600 mt-1">
                        5%
                      </p>
                      <p className="text-[10px] sm:text-xs text-slate-600 mt-1 leading-relaxed">
                        The standard marketplace commission for eligible completed
                        sales.
                      </p>
                    </div>

                    <div className="rounded-xl bg-white p-4 border border-emerald-100">
                      <p className="font-bold text-slate-900 text-sm">
                        Subscription benefit
                      </p>
                      <p className="text-xl sm:text-2xl font-extrabold text-emerald-600 mt-1">
                        Lower fees
                      </p>
                      <p className="text-[10px] sm:text-xs text-slate-600 mt-1 leading-relaxed">
                        An eligible subscription plan can reduce your applicable
                        marketplace commission.
                      </p>
                    </div>

                    <div className="rounded-xl bg-white p-4 border border-blue-100">
                      <p className="font-bold text-slate-900 text-sm">
                        Lowest possible rate
                      </p>
                      <p className="text-xl sm:text-2xl font-extrabold text-blue-600 mt-1">
                        0.5%
                      </p>
                      <p className="text-[10px] sm:text-xs text-slate-600 mt-1 leading-relaxed">
                        Depending on the active subscription plan, the rate may be
                        reduced as low as 0.5%.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                    <div className="rounded-xl bg-white p-4 border border-violet-100">
                      <p className="font-bold text-slate-900 text-sm">
                        What you should expect
                      </p>
                      <p className="text-[10px] sm:text-xs text-slate-600 mt-1 leading-relaxed">
                        You receive the amount remaining after applicable commission,
                        refunds, adjustments and other permitted deductions.
                      </p>
                    </div>

                    <div className="rounded-xl bg-white p-4 border border-violet-100">
                      <p className="font-bold text-slate-900 text-sm">
                        Where to check your rate
                      </p>
                      <p className="text-[10px] sm:text-xs text-slate-600 mt-1 leading-relaxed">
                        Your exact commission rate and calculation should be shown
                        in your vendor dashboard, sale/order breakdown or applicable
                        vendor terms.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl bg-violet-100/70 border border-violet-200 px-4 py-3">
                    <p className="text-[10px] sm:text-xs md:text-sm text-violet-900 leading-relaxed">
                      <span className="font-bold">Important:</span> The commission
                      rate depends on your current subscription plan. Your
                      subscription is optional, and the applicable rate shown in
                      your vendor dashboard or checkout is the rate that applies to
                      your account.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                {
                  title: 'Customer pays',
                  desc: 'The customer completes checkout through the supported payment method.',
                  icon: <CreditCard className="w-5 h-5 text-blue-600" />,
                },
                {
                  title: 'Order is fulfilled',
                  desc: 'The vendor processes the order and the order moves through the delivery workflow.',
                  icon: <PackageCheck className="w-5 h-5 text-emerald-600" />,
                },
                {
                  title: 'Vendor balance updates',
                  desc: 'After applicable commission, refunds, adjustments and other permitted deductions, the eligible vendor amount becomes available according to the payout rules.',
                  icon: <Wallet className="w-5 h-5 text-violet-600" />,
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-center gap-2">
                    {item.icon}
                    <h3 className="font-bold text-slate-900 text-sm">
                      {item.title}
                    </h3>
                  </div>

                  <p className="text-[10px] sm:text-xs text-slate-600 mt-2 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

        {/* =========================================================
            WALLET & PAYOUT
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-slate-50 border-y border-slate-200">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Your money"
              title="Understand your vendor wallet"
              description="Your wallet separates money earned from money that is still waiting to become withdrawable."
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
              <InfoCard
                icon={<CircleDollarSign className="w-5 h-5 text-emerald-600" />}
                title="Total Revenue"
              >
                The total value your business has generated through completed
                marketplace sales, subject to applicable adjustments and
                deductions.
              </InfoCard>

              <InfoCard
                icon={<Wallet className="w-5 h-5 text-blue-600" />}
                title="Available Balance"
              >
                Funds that have become eligible for withdrawal under Abuad
                Supply&apos;s settlement and payout rules.
              </InfoCard>

              <InfoCard
                icon={<Clock className="w-5 h-5 text-amber-600" />}
                title="Pending Balance"
              >
                Funds associated with orders that have not yet completed the
                required delivery, protection or settlement process.
              </InfoCard>
            </div>

            <div className="max-w-5xl mx-auto mt-6 rounded-3xl bg-white border border-slate-200 p-5 sm:p-7">
              <h3 className="font-extrabold text-slate-900 text-base md:text-xl">
                Example of the money flow
              </h3>

              <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3 mt-5">
                {[
                  'Customer places order',
                  'Payment is confirmed',
                  'Vendor fulfills order',
                  'Delivery is confirmed',
                  'Protection/settlement period',
                  'Funds become available',
                  'Vendor requests withdrawal',
                ].map((item, index) => (
                  <React.Fragment key={item}>
                    <div className="rounded-xl bg-slate-100 border border-slate-200 px-3 py-2 text-[10px] sm:text-xs font-semibold text-slate-700 text-center flex-1">
                      {index + 1}. {item}
                    </div>
                    {index < 6 && (
                      <ArrowRight className="hidden md:block w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </React.Fragment>
                ))}
              </div>

              <p className="text-[10px] sm:text-xs md:text-sm text-slate-500 mt-4 leading-relaxed">
                Never treat an order&apos;s gross selling price as the same thing
                as withdrawable profit. Commission, refunds, adjustments,
                pending settlement and other permitted deductions can affect
                the final available amount.
              </p>
            </div>
          </div>
        </section>

        {/* =========================================================
            PAYOUTS
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-white">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Withdrawals"
              title="Getting paid as a vendor"
              description="Keep your bank information accurate and make sure your account is eligible before requesting a withdrawal."
            />

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 max-w-6xl mx-auto">
              {[
                {
                  icon: <BadgeCheck className="w-5 h-5 text-emerald-600" />,
                  title: 'Eligible balance',
                  desc: 'Only funds that have cleared the applicable settlement conditions can become withdrawable.',
                },
                {
                  icon: <Banknote className="w-5 h-5 text-blue-600" />,
                  title: 'Bank details',
                  desc: 'Your registered payout account must be accurate and belong to the approved vendor/account holder where required.',
                },
                {
                  icon: <CalendarDays className="w-5 h-5 text-violet-600" />,
                  title: 'Withdrawal schedule',
                  desc: 'Vendor withdrawals are handled according to the current Abuad Supply payout schedule.',
                },
                {
                  icon: <ShieldCheck className="w-5 h-5 text-amber-600" />,
                  title: 'Security checks',
                  desc: 'Additional checks may apply to unusual, disputed, suspicious or high-risk transactions.',
                },
              ].map((item) => (
                <InfoCard
                  key={item.title}
                  icon={item.icon}
                  title={item.title}
                >
                  {item.desc}
                </InfoCard>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================
            ORDERS
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-slate-50 border-y border-slate-200">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="When you make a sale"
              title="What vendors must do after receiving an order"
              description="Fast, accurate fulfilment protects your account, your customer relationship and your seller reputation."
            />

            <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[                           
              ['Accept and review', 'Review the order details, including the product, quantity, variants, customer details and delivery instructions.'],
              ['Prepare the order', 'Pack the correct item safely and make sure it matches the approved listing and order details.'],
              ['Wait for pickup', 'The Abuad Supply team will contact you when the order is ready for pickup and arrange the collection with you.'],
              ['Hand over the order', 'Have the prepared order ready and hand it over to the Abuad Supply team or designated pickup representative.'],
              ['Abuad Supply handles delivery', 'The Abuad Supply team will manage the delivery or collection process and update the order status as the order progresses.'],
              ['Keep proof', 'Where required, keep evidence of the order preparation, pickup handover or other relevant confirmation requested by Abuad Supply.'],
              ].map(([title, desc], index) => (
                <div
                  key={title}
                  className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5"
                >
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-extrabold text-xs">
                    {index + 1}
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base mt-3">
                    {title}
                  </h3>
                  <p className="text-[10px] sm:text-xs md:text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================
            DELIVERY
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-white">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Fulfilment"
              title="Delivery and customer handover"
              description="Delivery is part of the customer experience. Vendors are expected to follow the delivery method attached to the order."
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 max-w-5xl mx-auto">
              <div className="rounded-3xl border border-emerald-100 bg-emerald-50 p-5 sm:p-7">
                <div className="flex items-center gap-3">
                  <Truck className="w-7 h-7 text-emerald-600" />
                  <h3 className="font-extrabold text-slate-900 text-lg">
                    Campus delivery
                  </h3>
                </div>

                <ul className="mt-5 space-y-3">
                  <Rule>Confirm the correct customer delivery information before dispatch.</Rule>
                  <Rule>Package the product securely.</Rule>
                  <Rule>Follow any rider or delivery workflow attached to the order.</Rule>
                  <Rule>Do not mark an order delivered before the customer actually receives it.</Rule>
                  <Rule>Use any required delivery confirmation method correctly.</Rule>
                </ul>
              </div>

              <div className="rounded-3xl border border-blue-100 bg-blue-50 p-5 sm:p-7">
                <div className="flex items-center gap-3">
                  <PackageCheck className="w-7 h-7 text-blue-600" />
                  <h3 className="font-extrabold text-slate-900 text-lg">
                    Proof of delivery
                  </h3>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 mt-4 leading-relaxed">
                  Depending on the delivery workflow, vendors/riders may be
                  required to use confirmation mechanisms such as an OTP,
                  customer confirmation, photo evidence, signature or another
                  approved method.
                </p>

                <div className="mt-5 rounded-xl bg-white/70 border border-blue-100 p-4">
                  <p className="font-bold text-blue-900 text-sm">
                    Important
                  </p>
                  <p className="text-[10px] sm:text-xs text-blue-800 mt-1">
                    False delivery confirmation can result in payment delays,
                    investigation, refunds, account restrictions or other
                    administrative action.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            RETURNS / REFUNDS
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-slate-50 border-y border-slate-200">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="After delivery"
              title="Returns, refunds and buyer protection"
              description="Vendors are part of the resolution process when a customer reports a valid issue."
            />

            <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4">
              <InfoCard
                icon={<RotateCcw className="w-5 h-5 text-rose-600" />}
                title="Return window"
              >
                Abuad Supply&apos;s planned buyer protection/return window is
                generally up to 5 days after delivery for eligible cases,
                subject to the applicable product and return rules.
              </InfoCard>

              <InfoCard
                icon={<Search className="w-5 h-5 text-blue-600" />}
                title="Dispute review"
              >
                A refund request does not automatically mean the vendor is
                at fault. The order, product, evidence, delivery information
                and relevant communications may be reviewed.
              </InfoCard>

              <InfoCard
                icon={<Scale className="w-5 h-5 text-violet-600" />}
                title="Fair resolution"
              >
                Eligible outcomes may include return, replacement, partial
                refund, full refund or another resolution depending on the
                circumstances and applicable marketplace policy.
              </InfoCard>
            </div>

            <div className="max-w-4xl mx-auto mt-6 rounded-2xl bg-white border border-slate-200 p-5">
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                Vendors should never ignore a dispute.
              </h3>
              <p className="text-[10px] sm:text-xs md:text-sm text-slate-600 mt-2 leading-relaxed">
                Provide the requested evidence and cooperate with the
                investigation. Deliberately misleading information, fake
                tracking, false delivery confirmation or refusal to cooperate
                may affect your account and future payouts.
              </p>
            </div>
          </div>
        </section>

        {/* =========================================================
            PRODUCT LISTINGS
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-white">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Your listings"
              title="How to create products customers actually understand"
              description="A good listing reduces questions, complaints, returns and cancellations."
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 max-w-6xl mx-auto">
              {[
                {
                  icon: <FileText className="w-5 h-5 text-blue-600" />,
                  title: 'Accurate title',
                  desc: 'Clearly identify the product and avoid misleading claims.',
                },
                {
                  icon: <Smartphone className="w-5 h-5 text-violet-600" />,
                  title: 'Good photos',
                  desc: 'Use clear images that genuinely represent the item being sold.',
                },
                {
                  icon: <CircleDollarSign className="w-5 h-5 text-emerald-600" />,
                  title: 'Correct price',
                  desc: 'Set your selling price correctly and include any relevant variant pricing.',
                },
                {
                  icon: <BookOpen className="w-5 h-5 text-orange-600" />,
                  title: 'Complete details',
                  desc: 'Include size, colour, specifications, quantity, condition and other relevant attributes.',
                },
              ].map((item) => (
                <InfoCard
                  key={item.title}
                  icon={item.icon}
                  title={item.title}
                >
                  {item.desc}
                </InfoCard>
              ))}
            </div>

            <div className="max-w-5xl mx-auto mt-7 rounded-3xl bg-slate-950 text-white p-5 sm:p-7">
              <h3 className="font-extrabold text-lg">
                Product types supported by the marketplace
              </h3>

              <div className="flex flex-wrap gap-2 mt-4">
                {[
                  'Physical products',
                  'Digital products',
                  'Services',
                  'Campus essentials',
                  'Electronics',
                  'Fashion',
                  'Home',
                  'School & study supplies',
                  'Entertainment & lifestyle',
                ].map((item) => (
                  <span
                    key={item}
                    className="px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-[9px] sm:text-xs text-slate-200"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            INVENTORY
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-slate-50 border-y border-slate-200">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Inventory"
              title="Do not oversell"
              description="Your product quantity must match what you can actually fulfil."
            />

            <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4">
              <InfoCard
                icon={<PackageCheck className="w-5 h-5 text-emerald-600" />}
                title="Stock"
              >
                Keep inventory quantities updated. When an item is sold out,
                update the listing instead of accepting orders you cannot
                fulfil.
              </InfoCard>

              <InfoCard
                icon={<ShoppingBag className="w-5 h-5 text-blue-600" />}
                title="Variants"
              >
                Where supported, maintain separate sizes, colours, options,
                SKUs and quantities so customers receive exactly what they
                selected.
              </InfoCard>

              <InfoCard
                icon={<AlertTriangle className="w-5 h-5 text-amber-600" />}
                title="Out of stock"
              >
                Repeated cancellations caused by inaccurate inventory can
                damage customer trust and may negatively affect vendor
                standing.
              </InfoCard>
            </div>
          </div>
        </section>

        {/* =========================================================
            REVIEWS
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-white">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Your reputation"
              title="Reviews and vendor performance matter"
              description="Your customers are part of your growth engine."
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 max-w-5xl mx-auto">
              <div className="rounded-3xl bg-amber-50 border border-amber-100 p-5 sm:p-7">
                <div className="flex items-center gap-3">
                  <Star className="w-7 h-7 text-amber-500" />
                  <h3 className="font-extrabold text-slate-900 text-lg">
                    Product reviews
                  </h3>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 mt-4 leading-relaxed">
                  Verified customers may leave reviews for eligible purchases.
                  Reviews help future customers understand product quality and
                  seller reliability.
                </p>

                <ul className="mt-5 space-y-3">
                  <Rule>Describe products accurately.</Rule>
                  <Rule>Provide consistent quality.</Rule>
                  <Rule>Package orders properly.</Rule>
                  <Rule>Resolve customer issues professionally.</Rule>
                </ul>
              </div>

              <div className="rounded-3xl bg-emerald-50 border border-emerald-100 p-5 sm:p-7">
                <div className="flex items-center gap-3">
                  <TrendingUp className="w-7 h-7 text-emerald-600" />
                  <h3 className="font-extrabold text-slate-900 text-lg">
                    Store performance
                  </h3>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 mt-4 leading-relaxed">
                  Vendor performance can be influenced by factors such as
                  fulfilment quality, cancellations, customer experience,
                  disputes, reviews, sales activity and compliance with
                  marketplace rules.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            RANKING & VISIBILITY
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-slate-50 border-y border-slate-200">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Get discovered"
              title="How vendor visibility and ranking work"
              description="Being approved does not mean every product will appear at the top of every page."
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
              <InfoCard
                icon={<BarChart3 className="w-5 h-5 text-blue-600" />}
                title="Organic visibility"
              >
                Search and category placement may depend on product relevance,
                availability, quality of the listing, customer engagement,
                sales activity and marketplace ranking signals.
              </InfoCard>

              <InfoCard
                icon={<Crown className="w-5 h-5 text-violet-600" />}
                title="Subscription benefits"
              >
                Eligible subscription tiers may provide additional visibility,
                analytics, seller tools, badges, listing capacity or priority
                support depending on the active plan.
              </InfoCard>

              <InfoCard
                icon={<Megaphone className="w-5 h-5 text-orange-600" />}
                title="Sponsored visibility"
              >
                Promotional or sponsored placement can give eligible products
                additional exposure. Paid visibility does not remove the
                requirement to provide accurate products and good service.
              </InfoCard>
            </div>

            <div className="max-w-4xl mx-auto mt-6 rounded-2xl bg-white border border-slate-200 p-5">
              <h3 className="font-bold text-slate-900 text-sm">
                Subscription and promotion are not the same thing.
              </h3>
              <p className="text-[10px] sm:text-xs md:text-sm text-slate-600 mt-2 leading-relaxed">
                A subscription is connected to the vendor&apos;s active plan and
                marketplace access/features. Sponsored promotion is an
                advertising/visibility mechanism for selected listings.
              </p>
            </div>
          </div>
        </section>

        {/* =========================================================
            PROMOTIONS
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-white">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Marketing"
              title="Promote your products without misleading customers"
              description="Promotion can increase exposure, but the product still needs to earn the sale."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 max-w-6xl mx-auto">
              <InfoCard
                icon={<Megaphone className="w-5 h-5 text-orange-600" />}
                title="Sponsored placement"
              >
                Eligible paid campaigns may give products additional
                visibility in relevant marketplace areas.
              </InfoCard>

              <InfoCard
                icon={<Search className="w-5 h-5 text-blue-600" />}
                title="Better listings"
              >
                Strong photos, relevant keywords, clear descriptions and
                accurate categories improve the customer&apos;s ability to find and
                understand your item.
              </InfoCard>

              <InfoCard
                icon={<Percent className="w-5 h-5 text-emerald-600" />}
                title="Promotions"
              >
                Discounts and offers must be genuine and should clearly state
                what the customer receives.
              </InfoCard>

              <InfoCard
                icon={<TrendingUp className="w-5 h-5 text-violet-600" />}
                title="Track results"
              >
                Use available analytics to understand impressions, clicks,
                product interest and sales.
              </InfoCard>
            </div>
          </div>
        </section>

        {/* =========================================================
            PROHIBITED / RESTRICTED
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-slate-950 text-white">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Important"
              title="Products and behaviour that can get your account restricted"
              description="Every vendor is responsible for following applicable Abuad Supply marketplace rules and applicable Nigerian laws."
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-5xl mx-auto">
              <div className="rounded-3xl bg-white/5 border border-white/10 p-5 sm:p-7">
                <div className="flex items-center gap-3">
                  <XCircle className="w-6 h-6 text-rose-400" />
                  <h3 className="font-extrabold text-white text-lg">
                    Do not list
                  </h3>
                </div>

                <ul className="mt-5 space-y-3">
                  <DarkRule>Counterfeit or fake branded goods.</DarkRule>
                  <DarkRule>Illegal goods or services.</DarkRule>
                  <DarkRule>Stolen goods.</DarkRule>
                  <DarkRule>Fraudulent or misleading listings.</DarkRule>
                  <DarkRule>Items prohibited by applicable law or marketplace rules.</DarkRule>
                  <DarkRule>Products that cannot legally be sold to the intended customers.</DarkRule>
                </ul>
              </div>

              <div className="rounded-3xl bg-white/5 border border-white/10 p-5 sm:p-7">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-6 h-6 text-emerald-400" />
                  <h3 className="font-extrabold text-white text-lg">
                    Do not do this
                  </h3>
                </div>

                <ul className="mt-5 space-y-3">
                  <DarkRule>Do not create duplicate or deceptive listings to manipulate search.</DarkRule>
                  <DarkRule>Do not fake reviews, ratings or customer activity.</DarkRule>
                  <DarkRule>Do not falsely mark an order as delivered.</DarkRule>
                  <DarkRule>Do not manipulate prices or promotions deceptively.</DarkRule>
                  <DarkRule>Do not bypass Abuad Supply&apos;s payment or marketplace systems to avoid applicable charges.</DarkRule>
                  <DarkRule>Do not harass, threaten or deceive customers, riders or administrators.</DarkRule>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            ACCOUNT SECURITY
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-white">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Protect your business"
              title="Vendor account security"
              description="Your vendor account can control your products, customer interactions and money. Treat it like your business bank account."
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
              <InfoCard
                icon={<Lock className="w-5 h-5 text-blue-600" />}
                title="Protect your login"
              >
                Never share your password, authentication codes or account
                recovery details with another person.
              </InfoCard>

              <InfoCard
                icon={<ShieldCheck className="w-5 h-5 text-emerald-600" />}
                title="Use correct information"
              >
                Keep your vendor name, contact details, bank information and
                verification information accurate.
              </InfoCard>

              <InfoCard
                icon={<AlertTriangle className="w-5 h-5 text-amber-600" />}
                title="Report problems"
              >
                Report suspicious activity, unauthorized account access,
                payment concerns or unusual orders through the official
                support channels.
              </InfoCard>
            </div>
          </div>
        </section>


        {/* =========================================================
            VENDOR RESPONSIBILITIES
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-white">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Your responsibility"
              title="The vendor code of conduct"
              description="A successful marketplace requires vendors to take responsibility for their products, customers and business activity."
            />

            <div className="max-w-4xl mx-auto rounded-3xl border-2 border-slate-200 bg-slate-50 p-5 sm:p-7 md:p-9">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  'Sell only products you are legally allowed to sell.',
                  'Describe products truthfully.',
                  'Use accurate prices and inventory.',
                  'Fulfil confirmed orders on time.',
                  'Package products appropriately.',
                  'Respond to customers professionally.',
                  'Cooperate with dispute investigations.',
                  'Keep payment and bank details accurate.',
                  'Do not manipulate reviews or rankings.',
                  'Do not attempt to bypass platform controls.',
                  'Keep your vendor profile information current.',
                  'Follow all applicable Abuad Supply policies.',
                ].map((item) => (
                  <Rule key={item}>{item}</Rule>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            WHAT HAPPENS WHEN THERE IS A PROBLEM
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-slate-950 text-white">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Account enforcement"
              title="What happens when vendor rules are broken?"
              description="Abuad Supply may take action when vendor behaviour creates customer harm, marketplace risk or policy violations."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 max-w-6xl mx-auto">
              {[
                ['Warning', 'Minor or first-time issues may result in a warning or request for correction.'],
                ['Investigation', 'Orders, transactions, listings and account activity may be reviewed.'],
                ['Restrictions', 'Listings, withdrawals, selling privileges or other features may be restricted where appropriate.'],
                ['Suspension', 'Serious or repeated violations may result in suspension or removal from the marketplace.'],
              ].map(([title, desc], index) => (
                <div
                  key={title}
                  className="rounded-2xl bg-white/5 border border-white/10 p-4 sm:p-5"
                >
                  <div className="text-emerald-400 font-extrabold text-xs">
                    STEP {index + 1}
                  </div>
                  <h3 className="font-bold text-white mt-2 text-sm sm:text-base">
                    {title}
                  </h3>
                  <p className="text-[10px] sm:text-xs text-slate-300 mt-2 leading-relaxed">
                    {desc}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-center max-w-3xl mx-auto text-[9px] sm:text-xs text-slate-400 mt-6 leading-relaxed">
              Any enforcement action should be considered together with the
              applicable marketplace terms, order circumstances and information
              available to Abuad Supply at the time.
            </p>
          </div>
        </section>

        {/* =========================================================
            HOW TO GROW
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-white">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Growth"
              title="How to build a stronger Abuad Supply store"
              description="There is no shortcut that replaces a good product and good service."
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 max-w-6xl mx-auto">
              {[
                {
                  icon: <BadgeCheck className="w-5 h-5 text-emerald-600" />,
                  title: 'Be reliable',
                  desc: 'Fulfil orders accurately and on time.',
                },
                {
                  icon: <Star className="w-5 h-5 text-amber-500" />,
                  title: 'Earn trust',
                  desc: 'Give customers the product they actually ordered.',
                },
                {
                  icon: <Megaphone className="w-5 h-5 text-orange-600" />,
                  title: 'Promote smartly',
                  desc: 'Use promotions when they make business sense.',
                },
                {
                  icon: <BarChart3 className="w-5 h-5 text-blue-600" />,
                  title: 'Study your data',
                  desc: 'Use analytics and sales information to improve.',
                },
              ].map((item) => (
                <InfoCard
                  key={item.title}
                  icon={item.icon}
                  title={item.title}
                >
                  {item.desc}
                </InfoCard>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================
            QUICK REFERENCE
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-emerald-50 border-y border-emerald-100">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Quick reference"
              title="Vendor checklist"
              description="Before you start selling, make sure you understand these essentials."
            />

            <div className="max-w-5xl mx-auto bg-white rounded-3xl border border-emerald-100 p-5 sm:p-7 shadow-sm">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-y-3 gap-x-8">
                {[
                  'I understand my vendor type.',
                  'I have submitted truthful verification information.',
                  'I understand my applicable registration fee.',
                  'I understand my subscription requirement.',
                  'I understand that commission may be deducted from eligible sales.',
                  'I know where to see my wallet balance.',
                  'I know the difference between pending and available funds.',
                  'I understand the order fulfilment process.',
                  'I understand delivery confirmation requirements.',
                  'I understand the applicable return/refund process.',
                  'I will keep inventory accurate.',
                  'I will only list permitted products.',
                  'I will not manipulate reviews or rankings.',
                  'I will respond to customers and admin requests.',
                  'I will keep my account and payment information secure.',
                ].map((item) => (
                  <Rule key={item}>{item}</Rule>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            FAQ
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-white">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Questions"
              title="Vendor FAQs"
              description="The questions vendors are most likely to ask before and after joining."
            />

            <div className="max-w-4xl mx-auto space-y-3">
              {[
                [
                'Is vendor registration free?',
                'Yes. Creating a vendor account and submitting your vendor registration application is completely free. You do not need to pay a registration fee just to apply to become a vendor.',
              ],
              [
                'Is a subscription required to become a vendor?',
                'No. A subscription is optional. You can register as a vendor for free without subscribing. Optional subscription plans may provide additional benefits, features or promotional opportunities where applicable.',
              ],
              [
                'What is the difference between registration and subscription?',
                'Registration is the free process of creating your vendor account and applying to sell on Abuad Supply. Subscription is an optional paid service that may provide additional vendor benefits. Paying for a subscription is not the same as registering.',
              ],
              [
                'Can anyone become a vendor?',
                'Anyone who meets the applicable Abuad Supply requirements may apply. Student vendors and external vendors may have different verification and onboarding requirements.',
              ],
              [
                'Does registration automatically approve me?',
                'No. Registration is an application and is free, but approval is not automatic. Your vendor information may be reviewed before selling access is granted.',
              ],
              [
                'Do I have to pay before I can register?',
                'No. You can complete the vendor registration process without paying a registration fee. Any optional subscription or other applicable charges are separate from registration.',
              ],
              [
                'What is commission?',
                'Commission is separate from vendor registration and optional subscriptions. Where applicable, a percentage or other marketplace commission may be deducted from completed sales according to the current Abuad Supply commission rules.',
              ],
              [
                'Do I get the full amount the customer pays?',
                'Not necessarily. Your final vendor balance can be affected by applicable commission, refunds, adjustments, pending settlement and other marketplace deductions.',
              ],
              [
                'Why is money showing as pending?',
                'Pending funds can relate to an order that has not yet completed delivery, buyer protection, dispute or settlement requirements.',
              ],
              [
                'When can I withdraw my money?',
                'When the funds become eligible under the current Abuad Supply payout rules and your account satisfies the applicable withdrawal requirements.',
              ],
              [
                'Can I sell services or digital products?',
                'The marketplace can support physical products, digital products and services where the relevant category and operational workflow allows them.',
              ],
              [
                'Can I cancel orders whenever I want?',
                'Vendors should not accept orders they cannot fulfil. Repeated or avoidable cancellations can negatively affect customer experience and vendor standing, contact Abuadsupply to cancel order.',
              ],
              
              [
                'Can I pay to rank higher?',
                'Abuad Supply may provide paid promotional or sponsored placement for eligible products. Promotional placement is separate from vendor registration and does not necessarily determine all marketplace ranking.',
              ],
              [
                'Can I have multiple stores?',
                'This depends on Abuad Supply account and vendor rules. Do not create duplicate accounts or stores to bypass restrictions.',
              ],
              [
                'Who controls the marketplace rules?',
                'AbuadSupply may update its vendor requirements, commission, optional subscriptions, promotions and operational policies as the marketplace evolves. Any applicable changes will be communicated through the appropriate channels.',
              ],
              ].map(([question, answer]) => (
                <details
                  key={question}
                  className="group rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden"
                >
                  <summary className="cursor-pointer list-none px-4 sm:px-5 py-4 font-bold text-slate-900 text-xs sm:text-sm md:text-base flex items-center justify-between gap-4">
                    <span>{question}</span>
                    <span className="text-slate-400 group-open:rotate-45 transition-transform text-lg">
                      +
                    </span>
                  </summary>

                  <div className="px-4 sm:px-5 pb-4 text-[10px] sm:text-xs md:text-sm text-slate-600 leading-relaxed">
                    {answer}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================
            SUPPORT
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-slate-50 border-y border-slate-200">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow="Need help?"
              title="Use the right support channel"
              description="Good documentation helps, but vendors will sometimes need direct assistance."
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
              <InfoCard
                icon={<HelpCircle className="w-5 h-5 text-blue-600" />}
                title="Account support"
              >
                Use the official Abuad Supply support process for login,
                verification, account or dashboard issues.
              </InfoCard>

              <InfoCard
                icon={<PackageCheck className="w-5 h-5 text-emerald-600" />}
                title="Order support"
              >
                Provide the order number and relevant details when requesting
                help with an order.
              </InfoCard>

              <InfoCard
                icon={<Wallet className="w-5 h-5 text-violet-600" />}
                title="Payment support"
              >
                For payment or withdrawal questions, keep your transaction and
                order references available.
              </InfoCard>
            </div>
          </div>
        </section>

        {/* =========================================================
            FINAL CTA
        ========================================================== */}
        <section className="py-12 sm:py-16 md:py-24 bg-gradient-to-br from-emerald-950 via-slate-950 to-slate-950 text-center px-4 relative overflow-hidden">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_rgba(16,185,129,0.3),_transparent_40%)]" />

          <div className="relative z-10 max-w-3xl mx-auto">
            <Zap className="w-8 h-8 md:w-12 md:h-12 text-emerald-400 mx-auto mb-4" />

            <h2 className="text-2xl sm:text-3xl md:text-5xl font-extrabold text-white">
              Ready to build your store?
            </h2>

            <p className="text-xs sm:text-sm md:text-lg text-emerald-100 mt-3 max-w-2xl mx-auto">
              Complete your vendor application, get approved and start building
              your business on Abuad Supply.
            </p>

            <Link href="/vendor/register">
              <button className="mt-6 bg-white text-slate-950 hover:bg-emerald-50 px-7 md:px-10 py-3 md:py-4 rounded-xl font-bold text-sm md:text-lg transition hover:scale-[1.02] shadow-2xl inline-flex items-center justify-center gap-2">
                Start Vendor Registration
                <ArrowRight className="w-4 h-4 md:w-5 md:h-5" />
              </button>
            </Link>

            <p className="text-[9px] sm:text-xs text-slate-400 mt-5">
              Always check your vendor dashboard and applicable Abuad Supply
              terms for the latest fees, rates and requirements.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

/* =========================================================
   Small helper components
========================================================= */

const DarkRule = ({ children }) => (
  <li className="flex items-start gap-2.5 text-[10px] sm:text-xs md:text-sm text-slate-300">
    <CheckCircle2 className="w-4 h-4 md:w-5 md:h-5 text-emerald-400 shrink-0 mt-0.5" />
    <span>{children}</span>
  </li>
);

const Building2Icon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="text-orange-400"
  >
    <path d="M3 21h18" />
    <path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" />
    <path d="M9 8h1" />
    <path d="M14 8h1" />
    <path d="M9 12h1" />
    <path d="M14 12h1" />
    <path d="M9 16h1" />
    <path d="M14 16h1" />
  </svg>
);

export default VendorLandingPage;