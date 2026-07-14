import { useState, useMemo } from "react";
import Head from "next/head";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import {
  FaSearch,
  FaChevronDown,
  FaChevronUp,
} from "react-icons/fa";

// ── Full FAQ data ──
const FAQ_ITEMS = [
  {
    id: 1,
    category: "general",
    question: "What is Aboad Supply?",
    answer: "Aboad Supply is a campus marketplace connecting students, vendors, and local businesses to buy and sell products securely.",
  },
  {
    id: 2,
    category: "vendor",
    question: "How do I become a vendor?",
    answer: "Click 'Become a Vendor' on the homepage, fill out the registration form, and upload your business documents for verification.",
  },
  {
    id: 3,
    category: "orders",
    question: "How do I track my order?",
    answer: "Go to your Order History, click on the order number, and you'll see real‑time tracking updates from the vendor.",
  },
  {
    id: 4,
    category: "payments",
    question: "What payment methods are accepted?",
    answer: "We accept credit/debit cards, bank transfers, and mobile money. All transactions are encrypted and secure.",
  },
  {
    id: 5,
    category: "returns",
    question: "What is your return policy?",
    answer: "You can request a return within 14 days of delivery for eligible items. Contact support to initiate the process.",
  },
  {
    id: 6,
    category: "vendor",
    question: "How do I promote my products?",
    answer: "Use the Vendor Dashboard to create coupons, feature listings, or run flash sales. Check the 'Promotions' tab.",
  },
  {
    id: 7,
    category: "general",
    question: "Is my personal information safe?",
    answer: "Yes, we use industry‑standard encryption and never share your data with third parties without your consent.",
  },
  {
    id: 8,
    category: "orders",
    question: "Can I cancel my order?",
    answer: "You can cancel within 1 hour of placing the order. After that, contact the vendor or support for assistance.",
  },
];

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "general", label: "General" },
  { id: "vendor", label: "Vendor" },
  { id: "orders", label: "Orders" },
  { id: "payments", label: "Payments" },
  { id: "returns", label: "Returns" },
];

// ── Accordion component – compact on mobile ──
const AccordionItem = ({ question, answer, isOpen, toggle }) => {
  return (
    <div className="border-b border-gray-200 hover:bg-gray-50/50">
      <button
        onClick={toggle}
        className="w-full flex justify-between items-center py-2.5 sm:py-4 text-left"
      >
        <span className="text-xs sm:text-sm font-medium text-gray-800 pr-2">{question}</span>
        {isOpen ? (
          <FaChevronUp className="text-xs sm:text-sm flex-shrink-0" />
        ) : (
          <FaChevronDown className="text-xs sm:text-sm flex-shrink-0" />
        )}
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ${
          isOpen ? "max-h-40 pb-2 sm:pb-4" : "max-h-0"
        }`}
      >
        <p className="text-gray-600 text-[11px] sm:text-sm">{answer}</p>
      </div>
    </div>
  );
};

// ── Main FAQ content – minimised ──
const FaqContent = () => {
  const [activeId, setActiveId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");

  const toggleItem = (id) => {
    setActiveId(activeId === id ? null : id);
  };

  const filteredItems = useMemo(() => {
    return FAQ_ITEMS.filter((item) => {
      const matchCategory =
        activeCategory === "all" || item.category === activeCategory;
      const matchSearch =
        searchTerm === "" ||
        item.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.answer.toLowerCase().includes(searchTerm.toLowerCase());
      return matchCategory && matchSearch;
    });
  }, [activeCategory, searchTerm]);

  return (
    <div className="py-4 sm:py-12 px-3 sm:px-4 max-w-4xl mx-auto">
      {/* Heading – smaller on mobile */}
      <h1 className="text-xl sm:text-4xl font-bold text-center mb-3 sm:mb-6">
        Frequently Asked Questions
      </h1>

      {/* Search – compact */}
      <div className="relative mb-4 sm:mb-8">
        <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs sm:text-sm" />
        <input
          className="w-full pl-8 sm:pl-10 py-1.5 sm:py-2 pr-3 border rounded-full text-xs sm:text-sm focus:ring-2 focus:ring-blue-300 outline-none"
          placeholder="Search questions..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Category filters – tiny pills */}
      <div className="flex flex-wrap gap-1.5 sm:gap-2 justify-center mb-4 sm:mb-8">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`px-2.5 sm:px-4 py-0.5 sm:py-1.5 rounded-full text-[10px] sm:text-sm border transition ${
              activeCategory === cat.id
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white text-gray-600 border-gray-200 hover:border-blue-300"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Accordion list – reduced padding */}
      <div className="bg-white rounded-xl shadow-sm p-2 sm:p-4">
        {filteredItems.length === 0 ? (
          <p className="text-center text-gray-500 text-sm py-4">
            No results found. Try a different keyword.
          </p>
        ) : (
          filteredItems.map((item) => (
            <AccordionItem
              key={item.id}
              question={item.question}
              answer={item.answer}
              isOpen={activeId === item.id}
              toggle={() => toggleItem(item.id)}
            />
          ))
        )}
      </div>

      {/* "Still need help?" – minimised */}
      <div className="text-center mt-6 sm:mt-10 bg-blue-50 p-4 sm:p-6 rounded-xl">
        <h3 className="font-semibold text-sm sm:text-lg">Still need help?</h3>
        <p className="text-gray-600 text-xs sm:text-sm mb-3 sm:mb-4">
          Our support team is ready to help you.
        </p>
        <Link
          href="/support"
          className="inline-flex items-center bg-blue-600 text-white px-4 sm:px-6 py-1.5 sm:py-2.5 rounded-full text-xs sm:text-sm font-medium hover:bg-blue-700 transition"
        >
          Contact Support →
        </Link>
      </div>
    </div>
  );
};

// ── Page export ──
export default function FAQPage() {
  return (
    <>
      <Head>
        <title>FAQ | Aboad Supply</title>
        <meta name="description" content="Frequently asked questions about Aboad Supply marketplace." />
      </Head>
      <Header />
      <FaqContent />
      <Footer />
    </>
  );
}