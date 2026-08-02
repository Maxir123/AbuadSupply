import { SignIn } from "@clerk/nextjs";
import Head from "next/head";

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORIES = [
  { label: "Textbooks", glyph: "book" },
  { label: "Fashion", glyph: "tag" },
  { label: "Food", glyph: "bag" },
  { label: "Tech", glyph: "bolt" },
  { label: "Services", glyph: "key", badge: "NEW" },
  { label: "Print & Docs", glyph: "doc" },
];

// ─── Icon System ──────────────────────────────────────────────────────────────

const ICONS = {
  book: (props) => (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M4 3.5h5.2a1.8 1.8 0 0 1 1.8 1.8v11.2a1.4 1.4 0 0 0-1.4-1.4H4V3.5Z" />
      <path d="M16 3.5h-5.2a1.8 1.8 0 0 0-1.8 1.8v11.2a1.4 1.4 0 0 1 1.4-1.4H16V3.5Z" />
    </svg>
  ),
  tag: (props) => (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M10.8 3h4.7a1 1 0 0 1 1 1v4.7a1 1 0 0 1-.3.7l-7.6 7.6a1 1 0 0 1-1.4 0l-4.7-4.7a1 1 0 0 1 0-1.4l7.6-7.6a1 1 0 0 1 .7-.3Z" />
      <circle cx="13.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  ),
  bag: (props) => (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M5 7.2h10l-.9 9.4a1.1 1.1 0 0 1-1.1 1H7a1.1 1.1 0 0 1-1.1-1L5 7.2Z" />
      <path d="M7.8 7.2V5.6a2.2 2.2 0 0 1 4.4 0v1.6" />
    </svg>
  ),
  bolt: (props) => (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M11.2 2.5 4.5 11.8h4.6l-.9 5.7 6.7-9.3h-4.6l.9-5.7Z" />
    </svg>
  ),
  key: (props) => (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="6.8" cy="13.2" r="2.8" />
      <path d="M8.9 11.1 15.5 4.5l1.4 1.4-1.6 1.6 1.6 1.6-1.4 1.4" />
    </svg>
  ),
  doc: (props) => (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M6 3h6l3 3v11H6V3Z" />
      <path d="M8 9.5h5M8 12.5h5M8 15h3" />
    </svg>
  ),
};

function Glyph({ type, className = "h-[18px] w-[18px]" }) {
  const Icon = ICONS[type];
  return Icon ? <Icon className={className} /> : null;
}

// ─── Clerk Appearance ─────────────────────────────────────────────────────────

const CLERK_APPEARANCE = {
  layout: {
    socialButtonsPlacement: "top",
    socialButtonsVariant: "blockButton",
  },
  variables: {
    colorPrimary: "#EA580C",
    colorText: "#1C1917",
    colorTextSecondary: "#79716B",
    colorBackground: "#FBF6EF",
    colorInputBackground: "#FFFFFF",
    colorInputBorder: "#E7DFD4",
    borderRadius: "0.875rem",
    fontFamily: "'Inter', system-ui, sans-serif",
  },
  elements: {
    // Added rootBox and max-w-full to prevent cropping and force centering
    rootBox: "w-full flex justify-center",
    cardBox: "w-full max-w-full bg-transparent shadow-none border-0 m-0",
    card: "w-full max-w-full bg-transparent p-0",
    logoBox: "flex justify-center mb-4",
    logoImage: "h-11 w-auto object-contain",
    headerTitle:
      "text-2xl sm:text-[1.75rem] font-semibold text-[#1C1917] tracking-tight font-['Space_Grotesk'] text-center",
    headerSubtitle: "text-[13.5px] text-[#79716B] mt-1.5 text-center",
    socialButtonsBlockButton: [
      "w-full flex items-center justify-center gap-2 bg-white border border-[#E7DFD4] rounded-xl px-3 py-2.5",
      "hover:border-orange-400 hover:bg-orange-50/40 transition-colors duration-150",
      "text-sm font-medium text-[#1C1917]",
      "focus:outline-none focus:ring-4 focus:ring-orange-100",
    ].join(" "),
    socialButtonsBlockButtonText: "font-medium text-[#1C1917] text-center",
    formButtonPrimary: [
      "w-full bg-orange-600 hover:bg-orange-700",
      "text-white rounded-xl py-2.5 text-sm font-semibold",
      "shadow-sm shadow-orange-900/10 transition-colors duration-150",
      "focus:outline-none focus:ring-4 focus:ring-orange-200",
    ].join(" "),
    formFieldInput: [
      "w-full bg-white border border-[#E7DFD4] text-[#1C1917] rounded-xl",
      "px-3.5 py-2.5 text-sm",
      "focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-100",
      "transition-all placeholder:text-[#A8A29E]",
    ].join(" "),
    formFieldLabel: "block text-[13px] font-medium text-[#44403C] mb-1.5",
    footerActionLink: "text-orange-600 hover:text-orange-700 font-semibold transition-colors",
    identityPreviewEditButtonIcon: "text-orange-600",
    dividerLine: "bg-[#E7DFD4]",
    dividerText:
      "px-3 text-[10px] font-['IBM_Plex_Mono'] font-medium text-[#A8A29E] uppercase tracking-[0.15em]",
    formFieldWarningText: "text-orange-600",
    formFieldErrorText: "text-red-600",
    form: "space-y-4",
    socialButtons: "space-y-2.5 mb-6",
  },
};

// ─── UI Components ────────────────────────────────────────────────────────────

function BrandPanel() {
  return (
    <div className="hidden md:flex md:w-2/5 relative flex-col justify-between bg-[#17140F] text-white px-10 lg:px-14 py-12 overflow-hidden">
      {/* Decorative blobs */}
      <div className="pointer-events-none absolute -top-24 -left-16 h-72 w-72 rounded-full bg-orange-600/25 blur-3xl" />
      <div className="pointer-events-none absolute bottom-10 -right-10 h-64 w-64 rounded-full bg-orange-500/10 blur-3xl" />

      <div className="relative">
        <span className="inline-block text-[11px] tracking-[0.22em] text-orange-400 font-['IBM_Plex_Mono'] uppercase">
          Abuad Supply · 2025
        </span>
        <h1 className="mt-6 text-4xl lg:text-[2.6rem] leading-[1.12] font-semibold font-['Space_Grotesk'] tracking-tight">
          Campus commerce,
          <br /> sorted.
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-white/60 max-w-[300px]">
          Buy from real ABUAD vendors, book campus services, and track every order from one account.
        </p>
      </div>

      <div className="relative grid grid-cols-3 gap-2.5 my-10">
        {CATEGORIES.map((category) => (
          <div
            key={category.label}
            className={`relative rounded-xl border p-3 flex flex-col gap-2.5 ${
              category.badge
                ? "border-orange-500/40 bg-orange-500/[0.08]"
                : "border-white/10 bg-white/[0.04]"
            }`}
          >
            {category.badge && (
              <span className="absolute -top-2 -right-1.5 text-[9px] font-['IBM_Plex_Mono'] font-medium tracking-wide bg-orange-500 text-white px-1.5 py-0.5 rounded-full">
                {category.badge}
              </span>
            )}
            <span className="text-orange-400">
              <Glyph type={category.glyph} />
            </span>
            <span className="text-[10.5px] font-['IBM_Plex_Mono'] uppercase tracking-wide text-white/70">
              {category.label}
            </span>
          </div>
        ))}
      </div>

      <div className="relative flex items-center gap-2 text-[13px] text-white/50">
        <span className="h-1.5 w-1.5 rounded-full bg-green-500 shrink-0" />
        Vendors are verified with a student ID before they go live
      </div>
    </div>
  );
}

function MobileBrandStrip() {
  return (
    <div className="md:hidden bg-[#17140F] text-white px-6 pt-8 pb-6 text-center sm:text-left">
      <span className="inline-block text-[10px] tracking-[0.22em] text-orange-400 font-['IBM_Plex_Mono'] uppercase">
        Abuad Supply · 2025
      </span>
      <h1 className="mt-1.5 text-2xl font-semibold font-['Space_Grotesk'] tracking-tight">
        Campus commerce, sorted.
      </h1>
    </div>
  );
}

function LoginForm() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-[#FBF6EF] px-4 py-8 sm:px-6 sm:py-14 overflow-x-hidden">
      {/* Adjusted max-w and added mx-auto to guarantee centered alignment */}
      <div className="w-full max-w-[380px] sm:max-w-[420px] mx-auto flex justify-center">
        <SignIn
          routing="hash"
          fallbackRedirectUrl="/user/profile"
          localization={{
            signIn: {
              start: {
                title: "Welcome back",
                subtitle: "Sign in to shop, sell, or book a campus service",
              },
            },
          }}
          appearance={CLERK_APPEARANCE}
        />
      </div>
    </div>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function LoginPage() {
  return (
    <>
      <Head>
        <title>Sign In - AbuadSupply</title>
        <meta name="description" content="Sign in to your account" />
        {/* Added essential mobile viewport tag to prevent browser resizing/clipping */}
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@500&display=swap"
          rel="stylesheet"
        />
      </Head>

      {/* Changed overflow-hidden to overflow-x-hidden so badges aren't sliced off */}
      <div className="min-h-screen flex flex-col md:flex-row overflow-x-hidden bg-[#FBF6EF]">
        <BrandPanel />
        <MobileBrandStrip />
        <LoginForm />
      </div>
    </>
  );
}