import React from 'react';
import Head from 'next/head';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import Link from 'next/link';
import {
  ShoppingCart,
  ShieldCheck,
  Zap,
  MapPin,
  Gift,
  Trophy,
  ArrowRight,
  UserPlus,
  Star,
  Search,
  CreditCard,
  PackageCheck,
  Truck,
  RotateCcw,
  Wallet,
  Headphones,
  Heart,
  Tag,
  Bell,
  Lock,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Smartphone,
  Clock,
  BadgeCheck,
  FileText,
  Ban,
  RefreshCw,
  Store,
  Users,
  ChevronDown,
} from 'lucide-react';

const BuyerLandingPage = () => {
  const faqItems = [
    {
      question: 'Do I need an account to shop on Abuad Supply?',
      answer:
        'You may browse products without an account, but an account is required for customer features such as placing orders, managing your profile, tracking purchases, viewing order history and using supported loyalty or account features.',
    },
    {
      question: 'Who can buy on Abuad Supply?',
      answer:
        'Abuad Supply is designed to allow customers to shop without requiring them to be vendors or verified sellers. Customers can purchase eligible products and services available on the marketplace.',
    },
    {
      question: 'How do I find a product?',
      answer:
        'Use search, categories, filters, product collections, deals, new arrivals and other marketplace discovery tools. Read the full product information before placing an order.',
    },
    {
      question: 'How do I know what I am buying?',
      answer:
        'Review the product title, photos, description, price, available variants, quantity, seller/store information, delivery information, ratings and reviews where available.',
    },
    {
      question: 'How does payment work?',
      answer:
        'At checkout, Abuad Supply displays the payment methods currently available for your order. Paystack is the primary supported online payment method, and other supported methods may appear where enabled.',
    },
    {
      question: 'Is cash on delivery available?',
      answer:
        'Cash on delivery may be available for eligible orders and locations where the marketplace enables it. Availability can depend on the order, vendor, delivery method and other operational conditions.',
    },
    {
      question: 'When will my order arrive?',
      answer:
        'Delivery time depends on the vendor, product, availability, delivery location, order volume and the selected delivery method. The applicable delivery information shown during the order process should be used as your reference.',
    },
    {
      question: 'Can I change my delivery information after ordering?',
      answer:
        'Contact Abuad Supply support as soon as possible if your delivery details are incorrect. Changes may not always be possible once an order has entered fulfilment or delivery.',
    },
    {
      question: 'Can I cancel an order?',
      answer:
        'Cancellation depends on the order status and applicable marketplace policy. Contact support quickly because an order that has already been processed, dispatched or delivered may not be cancellable.',
    },
    {
      question: 'Can I return an item?',
      answer:
        'Eligible orders may be returned within the applicable return window and according to the product-specific and marketplace return rules. Not every product or service will necessarily qualify for a return.',
    },
    {
      question: 'What happens if I receive the wrong or damaged item?',
      answer:
        'Report the problem promptly through the appropriate Abuad Supply support process and provide the requested order details and evidence. The order can then be reviewed for the appropriate resolution.',
    },
    {
      question: 'When do I get a refund?',
      answer:
        'Refund timing depends on the reason for the refund, the resolution of the case and the payment method used. Once a refund is approved and processed, the actual posting time can also depend on the payment provider.',
    },
    {
      question: 'Can I review a product?',
      answer:
        'Eligible customers may be able to leave a review after purchasing a product. Reviews should reflect your genuine experience and should not be manipulated or submitted dishonestly.',
    },
    {
      question: 'What are loyalty points?',
      answer:
        'Where the loyalty program is active, eligible purchases or activities may earn points according to the current Abuad Supply loyalty rules. Points, redemption values, expiry conditions and eligible transactions are determined by the active program terms.',
    },
    {
      question: 'Can I buy digital products or services?',
      answer:
        'Eligible digital products and services may be available alongside physical products. Their fulfilment process can differ from physical delivery and should be reviewed before checkout.',
    },
    {
      question: 'Who should I contact when something goes wrong?',
      answer:
        'Use the official Abuad Supply support channels and provide your order number, account information where appropriate, payment reference and a clear explanation of the issue.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans overflow-x-hidden">
      <Head>
        <title>How to Buy | Abuad Supply</title>
        <meta
          name="description"
          content="Learn how to shop on Abuad Supply, pay securely, track orders, receive deliveries, request returns and refunds, use loyalty features and get support."
        />
      </Head>

      <Header />

      <main className="flex-1">

        {/* =========================================================
            HERO
        ========================================================== */}
        <section className="relative overflow-hidden bg-gradient-to-br from-blue-950 via-blue-900 to-sky-800 text-white">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(56,189,248,0.25),_transparent_35%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,_rgba(16,185,129,0.16),_transparent_30%)]" />

          <div className="container mx-auto px-4 relative z-10 text-center py-10 sm:py-14 md:py-20">
            <span className="inline-flex items-center gap-1.5 bg-white/10 text-white border border-white/15 px-3 py-1.5 rounded-full mb-4 text-[9px] sm:text-xs font-semibold backdrop-blur-sm">
              <ShoppingCart className="w-3 h-3 sm:w-4 sm:h-4" />
              Abuad Supply Buyer Guide
            </span>

            <h1 className="text-3xl sm:text-4xl md:text-6xl font-extrabold tracking-tight leading-tight">
              Everything you need to know
              <br className="hidden sm:block" />
              before you shop.
            </h1>

            <p className="text-xs sm:text-sm md:text-lg text-blue-100 max-w-3xl mx-auto mt-4 leading-relaxed">
              Learn how to find products, compare sellers, pay, track orders,
              receive deliveries, handle returns and refunds, leave reviews,
              use promotions and get help when you need it.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 mt-6">
              <Link href="/products" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto bg-white text-blue-950 hover:bg-blue-50 px-6 md:px-8 py-3 md:py-3.5 rounded-xl font-bold text-sm md:text-base transition-all flex items-center justify-center gap-2 shadow-lg">
                  Start Shopping
                  <ArrowRight className="w-4 h-4 md:w-5 md:h-5" />
                </button>
              </Link>

              <a href="#how-it-works" className="w-full sm:w-auto">
                <button className="w-full sm:w-auto bg-white/10 hover:bg-white/15 text-white border border-white/20 px-6 md:px-8 py-3 md:py-3.5 rounded-xl font-bold text-sm md:text-base transition backdrop-blur">
                  Learn How It Works
                </button>
              </a>
            </div>

            <div className="flex flex-wrap justify-center gap-2 mt-6">
              {[
                'Secure Checkout',
                'Order Tracking',
                'Campus Delivery',
                'Buyer Support',
                'Product Reviews',
              ].map((item) => (
                <span
                  key={item}
                  className="text-[8px] sm:text-[10px] md:text-xs px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-blue-100"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================
            QUICK NAV
        ========================================================== */}
        <section className="bg-white border-b border-slate-200 sticky top-0 z-20">
          <div className="container mx-auto px-3 sm:px-4">
            <div className="flex gap-2 overflow-x-auto py-2 scrollbar-hide">
              {[
                ['#how-it-works', 'How It Works'],
                ['#shopping', 'Shopping'],
                ['#payments', 'Payments'],
                ['#delivery', 'Delivery'],
                ['#returns', 'Returns'],
                ['#loyalty', 'Loyalty'],
                ['#safety', 'Safety'],
                ['#faq', 'FAQ'],
              ].map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  className="whitespace-nowrap text-[9px] sm:text-xs font-semibold text-slate-600 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 px-3 py-1.5 rounded-full transition"
                >
                  {label}
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================
            WHY BUY
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-white">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-blue-600 mb-2">
                Why shop here?
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-900">
                Shopping built around convenience.
              </h2>

              <p className="text-[10px] sm:text-sm md:text-base text-slate-600 mt-2 sm:mt-3 leading-relaxed">
                Abuad Supply brings products from multiple vendors into one
                marketplace so customers can discover, compare and order from
                one place.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 max-w-6xl mx-auto">
              {[
                {
                  icon: <Search className="w-5 h-5 text-blue-600" />,
                  title: 'Find what you need',
                  desc: 'Search products and explore categories, deals, new arrivals and other collections.',
                  bg: 'bg-blue-50',
                },
                {
                  icon: <ShieldCheck className="w-5 h-5 text-emerald-600" />,
                  title: 'Protected checkout',
                  desc: 'Use the payment methods presented by Abuad Supply during checkout.',
                  bg: 'bg-emerald-50',
                },
                {
                  icon: <Truck className="w-5 h-5 text-orange-600" />,
                  title: 'Convenient delivery',
                  desc: 'Eligible orders can be delivered through the available campus or delivery workflow.',
                  bg: 'bg-orange-50',
                },
                {
                  icon: <Headphones className="w-5 h-5 text-violet-600" />,
                  title: 'Help when needed',
                  desc: 'Our support process is available for order, payment, account and marketplace issues.',
                  bg: 'bg-violet-50',
                },
              ].map((feature) => (
                <div
                  key={feature.title}
                  className="p-4 sm:p-5 rounded-2xl border border-slate-100 bg-white hover:shadow-md transition"
                >
                  <div
                    className={`w-10 h-10 rounded-xl ${feature.bg} flex items-center justify-center mb-3`}
                  >
                    {feature.icon}
                  </div>

                  <h3 className="text-sm sm:text-base md:text-lg font-bold text-slate-900">
                    {feature.title}
                  </h3>

                  <p className="text-[10px] sm:text-xs md:text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {feature.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================
            HOW IT WORKS
        ========================================================== */}
        <section
          id="how-it-works"
          className="py-10 sm:py-14 md:py-20 bg-slate-50 border-y border-slate-200"
        >
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-blue-600 mb-2">
                Simple process
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-900">
                From search to doorstep.
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 max-w-6xl mx-auto">
              {[
                ['01', 'Browse', 'Search and discover products.'],
                ['02', 'Compare', 'Check price, details, seller and reviews.'],
                ['03', 'Cart', 'Select your items and variants.'],
                ['04', 'Checkout', 'Enter delivery details and pay.'],
                ['05', 'Track', 'Follow your order status.'],
                ['06', 'Receive', 'Collect or receive your order.'],
              ].map(([number, title, description]) => (
                <div
                  key={number}
                  className="bg-white rounded-2xl border border-slate-200 p-4"
                >
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-extrabold text-xs">
                    {number}
                  </div>

                  <h3 className="font-bold text-slate-900 text-sm mt-3">
                    {title}
                  </h3>

                  <p className="text-[10px] sm:text-xs text-slate-600 mt-1.5 leading-relaxed">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================
            ACCOUNT
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-white">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-emerald-600 mb-2">
                Your account
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-900">
                Your Abuad Supply account is your shopping control center.
              </h2>

              <p className="text-[10px] sm:text-sm md:text-base text-slate-600 mt-2 sm:mt-3">
                Keep your profile and delivery information accurate so your
                orders can be processed correctly.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
              {[
                {
                  icon: <UserPlus className="w-5 h-5 text-blue-600" />,
                  title: 'Profile',
                  desc: 'Manage your personal information and account settings.',
                },
                {
                  icon: <MapPin className="w-5 h-5 text-orange-600" />,
                  title: 'Delivery details',
                  desc: 'Keep your applicable hostel, room, phone and delivery information accurate.',
                },
                {
                  icon: <FileText className="w-5 h-5 text-violet-600" />,
                  title: 'Order history',
                  desc: 'Review previous purchases and access relevant order information.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-5"
                >
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
                    {item.icon}
                  </div>

                  <h3 className="font-bold text-slate-900 text-sm sm:text-base mt-3">
                    {item.title}
                  </h3>

                  <p className="text-[10px] sm:text-xs md:text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================
            SHOPPING
        ========================================================== */}
        <section
          id="shopping"
          className="py-10 sm:py-14 md:py-20 bg-slate-50 border-y border-slate-200"
        >
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-blue-600 mb-2">
                Shopping
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-900">
                Check the details before you click Buy.
              </h2>

              <p className="text-[10px] sm:text-sm md:text-base text-slate-600 mt-2 sm:mt-3">
                Product pages contain the information you need to make an
                informed purchase.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 max-w-6xl mx-auto">
              {[
                {
                  icon: <FileText className="w-5 h-5 text-blue-600" />,
                  title: 'Product information',
                  desc: 'Read the description, specifications, condition and included items.',
                },
                {
                  icon: <Smartphone className="w-5 h-5 text-violet-600" />,
                  title: 'Photos',
                  desc: 'Look carefully at product images and compare them with the description.',
                },
                {
                  icon: <Tag className="w-5 h-5 text-emerald-600" />,
                  title: 'Price & variants',
                  desc: 'Check the selected size, colour, quantity, package or other available option.',
                },
                {
                  icon: <Store className="w-5 h-5 text-orange-600" />,
                  title: 'Seller/store',
                  desc: 'Review the vendor information, ratings and other available trust signals.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center mb-3">
                    {item.icon}
                  </div>

                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                    {item.title}
                  </h3>

                  <p className="text-[10px] sm:text-xs md:text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="max-w-4xl mx-auto mt-6 rounded-2xl bg-white border border-slate-200 p-5">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />

                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                    An important shopping rule
                  </h3>

                  <p className="text-[10px] sm:text-xs md:text-sm text-slate-600 mt-1.5 leading-relaxed">
                    Do not rely only on a product photo or title. The complete
                    product page, selected variant, price, quantity, vendor
                    information and checkout summary should be reviewed before
                    completing your purchase.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            CART AND CHECKOUT
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-white">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-violet-600 mb-2">
                Cart & checkout
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-900">
                Review everything before paying.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-5xl mx-auto">
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5 sm:p-7">
                <h3 className="font-extrabold text-slate-900 text-lg">
                  Your checkout should show
                </h3>

                <ul className="mt-5 space-y-3">
                  {[
                    'Products and selected variants',
                    'Quantities',
                    'Item prices',
                    'Applicable delivery cost',
                    'Applicable discounts or promotions',
                    'Order total',
                    'Delivery information',
                    'Available payment method',
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-[10px] sm:text-xs md:text-sm text-slate-700"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-3xl border border-blue-100 bg-blue-50 p-5 sm:p-7">
                <h3 className="font-extrabold text-slate-900 text-lg">
                  Before you click Pay
                </h3>

                <ul className="mt-5 space-y-3">
                  {[
                    'Confirm the correct product.',
                    'Confirm the selected variant and quantity.',
                    'Check your delivery information.',
                    'Review the final total.',
                    'Make sure the payment page is the official checkout flow.',
                    'Keep your payment/order reference after checkout.',
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-[10px] sm:text-xs md:text-sm text-slate-700"
                    >
                      <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            PAYMENTS
        ========================================================== */}
        <section
          id="payments"
          className="py-10 sm:py-14 md:py-20 bg-slate-950 text-white"
        >
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-sky-300 mb-2">
                Payments
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-white">
                Know what happens after you pay.
              </h2>

              <p className="text-[10px] sm:text-sm md:text-base text-slate-300 mt-2 sm:mt-3">
                Payment confirmation and order creation are connected, but a
                payment screen should never be treated as proof that your
                order has been delivered.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 max-w-6xl mx-auto">
              {[
                {
                  icon: <CreditCard className="w-5 h-5 text-blue-400" />,
                  title: 'Pay',
                  desc: 'Complete payment using an available checkout method.',
                },
                {
                  icon: <BadgeCheck className="w-5 h-5 text-emerald-400" />,
                  title: 'Confirm',
                  desc: 'The payment is checked before the order continues.',
                },
                {
                  icon: <PackageCheck className="w-5 h-5 text-orange-400" />,
                  title: 'Process',
                  desc: 'The vendor prepares the order for fulfilment.',
                },
                {
                  icon: <Truck className="w-5 h-5 text-violet-400" />,
                  title: 'Deliver',
                  desc: 'The order moves through the applicable delivery process.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl bg-white/5 border border-white/10 p-4 sm:p-5"
                >
                  <div>{item.icon}</div>

                  <h3 className="font-bold text-white text-sm sm:text-base mt-3">
                    {item.title}
                  </h3>

                  <p className="text-[10px] sm:text-xs text-slate-300 mt-1.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="max-w-4xl mx-auto mt-6 rounded-2xl bg-white/5 border border-white/10 p-5">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />

                <div>
                  <h3 className="font-bold text-white text-sm">
                    Keep your payment reference.
                  </h3>

                  <p className="text-[10px] sm:text-xs md:text-sm text-slate-300 mt-1.5 leading-relaxed">
                    If a payment succeeds but your order does not appear
                    correctly, contact support with your account information,
                    payment reference and any available order reference.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            DELIVERY
        ========================================================== */}
        <section
          id="delivery"
          className="py-10 sm:py-14 md:py-20 bg-white"
        >
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-orange-600 mb-2">
                Delivery
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-900">
                Getting your order delivered.
              </h2>

              <p className="text-[10px] sm:text-sm md:text-base text-slate-600 mt-2 sm:mt-3">
                Delivery options and timing depend on your order and the
                fulfilment method available for it.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 max-w-5xl mx-auto">
              <div className="rounded-3xl bg-orange-50 border border-orange-100 p-5 sm:p-7">
                <div className="flex items-center gap-3">
                  <MapPin className="w-7 h-7 text-orange-600" />
                  <h3 className="font-extrabold text-slate-900 text-lg">
                    Campus delivery
                  </h3>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 mt-4 leading-relaxed">
                  Eligible orders may be delivered to the customer&apos;s
                  applicable hostel, room or other supported campus location.
                  Enter a clear and accurate delivery location.
                </p>

                <ul className="mt-5 space-y-3">
                  {[
                    'Use your correct phone number.',
                    'Provide the correct hostel/room information.',
                    'Be available or follow the delivery instructions provided.',
                    'Do not falsely confirm that you received an order.',
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-[10px] sm:text-xs md:text-sm text-slate-700"
                    >
                      <CheckCircle2 className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-3xl bg-blue-50 border border-blue-100 p-5 sm:p-7">
                <div className="flex items-center gap-3">
                  <PackageCheck className="w-7 h-7 text-blue-600" />
                  <h3 className="font-extrabold text-slate-900 text-lg">
                    Delivery confirmation
                  </h3>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 mt-4 leading-relaxed">
                  Depending on the order workflow, delivery may involve an OTP,
                  customer confirmation, signature, photo evidence or another
                  approved verification mechanism.
                </p>

                <div className="mt-5 rounded-xl bg-white border border-blue-100 p-4">
                  <p className="font-bold text-blue-900 text-sm">
                    Check the package before confirming
                  </p>

                  <p className="text-[10px] sm:text-xs text-blue-800 mt-1.5 leading-relaxed">
                    Where practical, check that the package corresponds to the
                    order before completing any required delivery confirmation.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            TRACKING
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-slate-50 border-y border-slate-200">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-blue-600 mb-2">
                Track your order
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-900">
                Know what stage your order is in.
              </h2>
            </div>

            <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {[
                ['Placed', 'Your order has been created.'],
                ['Paid', 'Payment has been confirmed where applicable.'],
                ['Processing', 'The vendor is preparing your order.'],
                ['Out for delivery', 'The order has entered the delivery process.'],
                ['Delivered', 'The order has been marked as delivered.'],
              ].map(([status, desc], index) => (
                <div
                  key={status}
                  className="bg-white rounded-2xl border border-slate-200 p-4"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center text-[10px] font-extrabold">
                      {index + 1}
                    </div>

                    <h3 className="font-bold text-slate-900 text-sm">
                      {status}
                    </h3>
                  </div>

                  <p className="text-[10px] sm:text-xs text-slate-600 mt-2 leading-relaxed">
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================
            CANCEL
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-white">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-slate-600 mb-2">
                Changes & cancellations
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-900">
                Need to change your order?
              </h2>
            </div>

            <div className="max-w-4xl mx-auto rounded-3xl border border-slate-200 bg-slate-50 p-5 sm:p-7">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    icon: <Clock className="w-5 h-5 text-amber-600" />,
                    title: 'Act quickly',
                    desc: 'The earlier you contact support, the more likely it is that an eligible change can be handled before fulfilment advances.',
                  },
                  {
                    icon: <RefreshCw className="w-5 h-5 text-blue-600" />,
                    title: 'Changes are not guaranteed',
                    desc: 'Once an order has been processed, dispatched or otherwise progressed, changes may no longer be possible.',
                  },
                  {
                    icon: <Ban className="w-5 h-5 text-rose-600" />,
                    title: 'Cancellation rules apply',
                    desc: 'Cancellation and refund outcomes depend on order status and the applicable marketplace rules.',
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl bg-white border border-slate-200 p-4"
                  >
                    {item.icon}

                    <h3 className="font-bold text-slate-900 text-sm mt-3">
                      {item.title}
                    </h3>

                    <p className="text-[10px] sm:text-xs text-slate-600 mt-1.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            RETURNS
        ========================================================== */}
        <section
          id="returns"
          className="py-10 sm:py-14 md:py-20 bg-slate-50 border-y border-slate-200"
        >
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-rose-600 mb-2">
                Returns & refunds
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-900">
                Something isn&apos;t right? Here&apos;s what to do.
              </h2>

              <p className="text-[10px] sm:text-sm md:text-base text-slate-600 mt-2 sm:mt-3">
                Eligible customers can use the applicable return and dispute
                process for qualifying orders.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
              <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-7">
                <RotateCcw className="w-6 h-6 text-rose-600" />

                <h3 className="font-extrabold text-slate-900 text-lg mt-3">
                  Report promptly
                </h3>

                <p className="text-[10px] sm:text-xs md:text-sm text-slate-600 mt-2 leading-relaxed">
                  Abuad Supply&apos;s planned buyer protection/return window is
                  generally up to 5 days after delivery for eligible cases.
                  Product-specific rules can apply.
                </p>
              </div>

              <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-7">
                <Search className="w-6 h-6 text-blue-600" />

                <h3 className="font-extrabold text-slate-900 text-lg mt-3">
                  Provide evidence
                </h3>

                <p className="text-[10px] sm:text-xs md:text-sm text-slate-600 mt-2 leading-relaxed">
                  Keep the order number and provide useful information such as
                  photographs, videos, package condition or a description of
                  what went wrong when requested.
                </p>
              </div>

              <div className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-7">
                <Wallet className="w-6 h-6 text-emerald-600" />

                <h3 className="font-extrabold text-slate-900 text-lg mt-3">
                  Refund outcome
                </h3>

                <p className="text-[10px] sm:text-xs md:text-sm text-slate-600 mt-2 leading-relaxed">
                  Depending on the case, the resolution may involve a return,
                  replacement, partial refund, full refund or another permitted
                  outcome.
                </p>
              </div>
            </div>

            <div className="max-w-4xl mx-auto mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />

                <div>
                  <h3 className="font-bold text-amber-900 text-sm">
                    Not every item has the same return conditions.
                  </h3>

                  <p className="text-[10px] sm:text-xs md:text-sm text-amber-800 mt-1.5 leading-relaxed">
                    Products that are digital, personalised, consumable,
                    hygienic, service-based or otherwise subject to special
                    conditions may have different return or cancellation
                    rules. Check the applicable product and marketplace terms.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            REVIEWS
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-white">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-amber-600 mb-2">
                Reviews
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-900">
                Your experience helps the next shopper.
              </h2>
            </div>

            <div className="max-w-4xl mx-auto rounded-3xl bg-amber-50 border border-amber-100 p-5 sm:p-7">
              <div className="flex items-start gap-4">
                <Star className="w-7 h-7 text-amber-500 shrink-0" />

                <div>
                  <h3 className="font-extrabold text-slate-900 text-lg">
                    Leave honest reviews.
                  </h3>

                  <p className="text-xs sm:text-sm md:text-base text-slate-600 mt-2 leading-relaxed">
                    Reviews should describe your genuine experience with the
                    product and purchase. Do not submit fake reviews, receive
                    incentives in exchange for misleading ratings, impersonate
                    another customer or attempt to manipulate a vendor&apos;s
                    reputation.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
                    {[
                      'Product quality',
                      'Accuracy of listing',
                      'Overall experience',
                    ].map((item) => (
                      <div
                        key={item}
                        className="rounded-xl bg-white border border-amber-100 p-3 text-center text-[10px] sm:text-xs font-semibold text-slate-700"
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            DEALS / DISCOUNTS
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-slate-50 border-y border-slate-200">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-orange-600 mb-2">
                Deals & promotions
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-900">
                Spend less when the right deal comes along.
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 max-w-6xl mx-auto">
              {[
                {
                  icon: <Tag className="w-5 h-5 text-orange-600" />,
                  title: 'Deals',
                  desc: 'Browse eligible discounted products and limited-time offers.',
                },
                {
                  icon: <Gift className="w-5 h-5 text-rose-600" />,
                  title: 'Coupons',
                  desc: 'Where available, apply eligible coupons according to their conditions.',
                },
                {
                  icon: <Trophy className="w-5 h-5 text-amber-600" />,
                  title: 'Rewards',
                  desc: 'Participate in eligible loyalty or reward activities when they are active.',
                },
                {
                  icon: <Bell className="w-5 h-5 text-blue-600" />,
                  title: 'Notifications',
                  desc: 'Watch for relevant order, deal and account notifications.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center">
                    {item.icon}
                  </div>

                  <h3 className="font-bold text-slate-900 text-sm sm:text-base mt-3">
                    {item.title}
                  </h3>

                  <p className="text-[10px] sm:text-xs md:text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================
            LOYALTY
        ========================================================== */}
        <section
          id="loyalty"
          className="py-10 sm:py-14 md:py-20 bg-white"
        >
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-violet-600 mb-2">
                Loyalty
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-900">
                Rewards can make repeat shopping more valuable.
              </h2>

              <p className="text-[10px] sm:text-sm md:text-base text-slate-600 mt-2 sm:mt-3">
                Loyalty features are controlled by the active Abuad Supply
                rewards program.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
              {[
                {
                  icon: <Trophy className="w-6 h-6 text-violet-600" />,
                  title: 'Earn',
                  desc: 'Eligible purchases or activities may earn points according to the current loyalty rules.',
                },
                {
                  icon: <Gift className="w-6 h-6 text-rose-600" />,
                  title: 'Redeem',
                  desc: 'Eligible points may be exchanged for supported rewards, discounts or benefits.',
                },
                {
                  icon: <Clock className="w-6 h-6 text-amber-600" />,
                  title: 'Know the rules',
                  desc: 'Points may have expiry dates, eligible products, minimums or other restrictions.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-3xl border border-slate-200 bg-slate-50 p-5 sm:p-7"
                >
                  {item.icon}

                  <h3 className="font-extrabold text-slate-900 text-lg mt-3">
                    {item.title}
                  </h3>

                  <p className="text-[10px] sm:text-xs md:text-sm text-slate-600 mt-2 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================
            DIGITAL + SERVICES
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-slate-50 border-y border-slate-200">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-blue-600 mb-2">
                More than physical products
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-900">
                Some purchases work differently.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
              {[
                {
                  icon: <PackageCheck className="w-6 h-6 text-blue-600" />,
                  title: 'Physical products',
                  desc: 'Delivered or collected using the applicable fulfilment workflow.',
                },
                {
                  icon: <Smartphone className="w-6 h-6 text-violet-600" />,
                  title: 'Digital products',
                  desc: 'May be delivered electronically rather than through physical campus delivery.',
                },
                {
                  icon: <Users className="w-6 h-6 text-emerald-600" />,
                  title: 'Services',
                  desc: 'May involve scheduling, communication or fulfilment terms specific to the service.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-3xl bg-white border border-slate-200 p-5 sm:p-7"
                >
                  {item.icon}

                  <h3 className="font-extrabold text-slate-900 text-lg mt-3">
                    {item.title}
                  </h3>

                  <p className="text-[10px] sm:text-xs md:text-sm text-slate-600 mt-2 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="max-w-4xl mx-auto mt-6 rounded-2xl bg-white border border-slate-200 p-5">
              <p className="text-[10px] sm:text-xs md:text-sm text-slate-600 leading-relaxed">
                <strong className="text-slate-900">
                  Important:
                </strong>{' '}
                A digital product or service may not follow the same delivery,
                cancellation or return process as a physical item. Review the
                product&apos;s applicable information before checkout.
              </p>
            </div>
          </div>
        </section>

        {/* =========================================================
            SAFETY
        ========================================================== */}
        <section
          id="safety"
          className="py-10 sm:py-14 md:py-20 bg-slate-950 text-white"
        >
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-emerald-400 mb-2">
                Safety & security
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-white">
                Protect yourself and your account.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-5xl mx-auto">
              <div className="rounded-3xl bg-white/5 border border-white/10 p-5 sm:p-7">
                <div className="flex items-center gap-3">
                  <Lock className="w-6 h-6 text-emerald-400" />

                  <h3 className="font-extrabold text-white text-lg">
                    Account security
                  </h3>
                </div>

                <ul className="mt-5 space-y-3">
                  {[
                    'Never share your password or authentication codes.',
                    'Use the official Abuad Supply website or app experience.',
                    'Keep your phone number and account information current.',
                    'Report suspicious account activity promptly.',
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-[10px] sm:text-xs md:text-sm text-slate-300"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-3xl bg-white/5 border border-white/10 p-5 sm:p-7">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-6 h-6 text-amber-400" />

                  <h3 className="font-extrabold text-white text-lg">
                    Avoid scams
                  </h3>
                </div>

                <ul className="mt-5 space-y-3">
                  {[
                    'Do not send payment to a personal account because someone claims to be a vendor.',
                    'Do not share OTPs or authentication codes with another person.',
                    'Do not complete payment through an unofficial link.',
                    'Contact official support when something looks suspicious.',
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-[10px] sm:text-xs md:text-sm text-slate-300"
                    >
                      <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            CUSTOMER RESPONSIBILITIES
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-white">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-slate-600 mb-2">
                Your responsibilities
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-900">
                Good marketplace experiences work both ways.
              </h2>
            </div>

            <div className="max-w-4xl mx-auto rounded-3xl border-2 border-slate-200 bg-slate-50 p-5 sm:p-7 md:p-9">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  'Provide accurate contact and delivery information.',
                  'Pay for orders using supported payment methods.',
                  'Be available for delivery where required.',
                  'Do not falsely claim that an order was not received.',
                  'Use returns and refunds honestly.',
                  'Do not abuse promotions, coupons or loyalty programs.',
                  'Leave genuine and fair reviews.',
                  'Treat vendors, riders and support staff respectfully.',
                  'Do not attempt to manipulate marketplace systems.',
                  'Report problems honestly and promptly.',
                ].map((item) => (
                  <li
                    key={item}
                    className="list-none flex items-start gap-2.5 text-[10px] sm:text-xs md:text-sm text-slate-700"
                  >
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            SUPPORT
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-blue-50 border-y border-blue-100">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-blue-600 mb-2">
                Support
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-900">
                Need help? Give support the details they need.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl mx-auto">
              {[
                {
                  icon: <PackageCheck className="w-5 h-5 text-blue-600" />,
                  title: 'Order issue',
                  desc: 'Include your order number, product and a description of the problem.',
                },
                {
                  icon: <CreditCard className="w-5 h-5 text-emerald-600" />,
                  title: 'Payment issue',
                  desc: 'Keep your payment reference and order/account details available.',
                },
                {
                  icon: <UserPlus className="w-5 h-5 text-violet-600" />,
                  title: 'Account issue',
                  desc: 'Explain what happened and provide the relevant account information securely through official support.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl bg-white border border-blue-100 p-5"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                    {item.icon}
                  </div>

                  <h3 className="font-bold text-slate-900 text-sm sm:text-base mt-3">
                    {item.title}
                  </h3>

                  <p className="text-[10px] sm:text-xs md:text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="text-center mt-6">
              <Link href="/support">
                <button className="inline-flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition">
                  Visit Support
                  <ArrowRight className="w-4 h-4" />
                </button>
              </Link>
            </div>
          </div>
        </section>

        {/* =========================================================
            FAQ
        ========================================================== */}
        <section
          id="faq"
          className="py-10 sm:py-14 md:py-20 bg-white"
        >
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-blue-600 mb-2">
                FAQ
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-900">
                Questions customers ask.
              </h2>
            </div>

            <div className="max-w-4xl mx-auto space-y-3">
              {faqItems.map((item) => (
                <details
                  key={item.question}
                  className="group rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden"
                >
                  <summary className="cursor-pointer list-none px-4 sm:px-5 py-4 font-bold text-slate-900 text-xs sm:text-sm md:text-base flex items-center justify-between gap-4">
                    <span>{item.question}</span>

                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 group-open:rotate-180 transition-transform" />
                  </summary>

                  <div className="px-4 sm:px-5 pb-4 text-[10px] sm:text-xs md:text-sm text-slate-600 leading-relaxed">
                    {item.answer}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* =========================================================
            BUYER CHECKLIST
        ========================================================== */}
        <section className="py-10 sm:py-14 md:py-20 bg-slate-50 border-y border-slate-200">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
              <div className="text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.18em] text-emerald-600 mb-2">
                Quick checklist
              </div>

              <h2 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-slate-900">
                Before you place an order.
              </h2>
            </div>

            <div className="max-w-4xl mx-auto bg-white rounded-3xl border border-slate-200 p-5 sm:p-7 shadow-sm">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-y-3 gap-x-8">
                {[
                  'I checked the product description.',
                  'I selected the correct variant and quantity.',
                  'I checked the price and applicable charges.',
                  'I reviewed the seller/store information.',
                  'I checked available reviews.',
                  'My phone number is correct.',
                  'My delivery location is correct.',
                  'I understand the delivery method.',
                  'I understand applicable return conditions.',
                  'I will keep my payment/order reference.',
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-start gap-2.5 text-[10px] sm:text-xs md:text-sm text-slate-700"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            FINAL CTA
        ========================================================== */}
        <section className="py-12 sm:py-16 md:py-24 bg-blue-950 text-center px-4 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(56,189,248,0.22),_transparent_40%)]" />

          <div className="relative z-10 max-w-3xl mx-auto">
            <ShoppingCart className="w-9 h-9 md:w-14 md:h-14 text-sky-400 mx-auto mb-4" />

            <h2 className="text-2xl sm:text-3xl md:text-5xl font-extrabold text-white">
              Ready to shop?
            </h2>

            <p className="text-xs sm:text-sm md:text-lg text-blue-100 max-w-2xl mx-auto mt-3">
              Find what you need, compare your options and place your order
              through Abuad Supply.
            </p>

            <Link href="/products">
              <button className="mt-6 bg-white text-blue-950 hover:bg-blue-50 px-7 md:px-10 py-3 md:py-4 rounded-xl font-bold text-sm md:text-lg transition-all hover:scale-[1.02] shadow-xl inline-flex items-center justify-center gap-2">
                Browse Products
                <ArrowRight className="w-4 h-4 md:w-5 md:h-5" />
              </button>
            </Link>

            <p className="text-[9px] sm:text-xs text-blue-300 mt-5">
              Product, delivery, payment, return and promotional conditions
              displayed at checkout or on the applicable product page take
              precedence for that order.
            </p>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
};

export default BuyerLandingPage;