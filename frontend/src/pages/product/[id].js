// pages/product/[id].js – Redesigned UI with responsive, differently-handled specifications

import React, { useEffect, useState, useMemo, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/router";
import { useDispatch, useSelector } from "react-redux";
import Image from "next/image";
import Head from "next/head";
import axios from "axios";
import { toast } from "react-toastify";

import {
  AiFillHeart,
  AiOutlineHeart,
  AiOutlineShoppingCart,
  AiOutlineStar,
  AiFillStar,
} from "react-icons/ai";
import {
  FaStar,
  FaRegStar,
  FaStarHalfAlt,
  FaChevronLeft,
  FaChevronRight,
  FaCheckCircle,
  FaPlus,
  FaMinus,
} from "react-icons/fa";
import { MdOutlineVerified, MdOutlineLocalShipping, MdOutlineFlag, MdOutlineShare } from "react-icons/md";
import { HiOutlinePhotograph } from "react-icons/hi";

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ProductCard from "@/components/product/ProductCard";
import ReportModal from "@/components/common/ReportModal";

import { addItemToCart } from "@/redux/slices/cartSlice";
import {
  addItemToWishList,
  removeItemFromWishList,
} from "@/redux/slices/wishListSlice";

// Format NGN
const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount || 0);
};

// Helper to format date
const formatDate = (dateString) => {
  const options = { year: "numeric", month: "long", day: "numeric" };
  return new Date(dateString).toLocaleDateString(undefined, options);
};

// Get initials for avatar
const getInitials = (name) => {
  if (!name) return "?";
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

// ── Scrollable Row ──
const ScrollableRow = ({ title, children }) => {
  const scrollRef = useRef(null);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const scrollAmount =
        direction === "left" ? scrollLeft - clientWidth : scrollLeft + clientWidth;
      scrollRef.current.scrollTo({ left: scrollAmount, behavior: "smooth" });
    }
  };

  return (
    <div className="relative my-8">
      {title && (
        <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 flex items-center">
          <span className="border-l-4 border-indigo-500 pl-3">{title}</span>
        </h2>
      )}
      <div className="relative group">
        <button
          onClick={() => scroll("left")}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white/90 hover:bg-white shadow-lg rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-0 focus:outline-none"
          aria-label="Scroll left"
        >
          <FaChevronLeft className="text-gray-600 text-sm" />
        </button>
        <div
          ref={scrollRef}
          className="flex gap-4 overflow-x-auto scrollbar-hide scroll-smooth pb-4"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {children}
        </div>
        <button
          onClick={() => scroll("right")}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/90 hover:bg-white shadow-lg rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity focus:outline-none"
          aria-label="Scroll right"
        >
          <FaChevronRight className="text-gray-600 text-sm" />
        </button>
      </div>
    </div>
  );
};

// ── Attribute Icons ──
// Trimmed to attributes that actually appear on physical products. The old
// dictionary tried to cover cars, real estate, books, and jobs in the same
// map used for product specs — most keys never matched, so most rows just
// rendered with no icon. Anything not in this list gets a neutral fallback
// dot instead of silently rendering blank.
import {
  FaTag,
  FaRuler,
  FaPalette,
  FaCogs,
  FaBuilding,
  FaUser,
  FaLayerGroup,
  FaCalendarAlt,
} from "react-icons/fa";

const attributeIcons = {
  brand: FaTag,
  size: FaRuler,
  color: FaPalette,
  material: FaCogs,
  gender: FaUser,
  model: FaTag,
  weight: FaLayerGroup,
  dimensions: FaRuler,
  condition: FaCheckCircle,
  warranty: FaCalendarAlt,
  processor: FaCogs,
  memory: FaLayerGroup,
  storage: FaLayerGroup,
  display: FaRuler,
  manufacturer: FaBuilding,
};

// ── Full Specifications Section ──
// Pulled completely out of the hero card and given its own section further
// down the page — cramming every spec into the same card as name/price/cart
// is what made the hero card so tall on mobile. This section:
// - Uses a real 2-column grid starting at mobile (not just desktop), via
//   CSS `columns` so the browser balances the two columns by actual
//   rendered height rather than raw item count.
// - Label sits above the value (never beside it), so a long spec name can
//   never get crushed by a long value fighting it for space on one line —
//   the bug that produced "pr...", "d.", "G...", "KE..." labels.
// - Shows only a capped preview by default and lets the person opt into
//   the full list, instead of dumping the entire spec sheet on mobile.
const SPEC_PREVIEW_COUNT = 6;

const ProductSpecificationsSection = ({ specifications }) => {
  const [expanded, setExpanded] = useState(false);

  if (!specifications || specifications.length === 0) return null;
  const validSpecs = specifications.filter((spec) => spec.name && spec.value);
  if (validSpecs.length === 0) return null;

  const hasMore = validSpecs.length > SPEC_PREVIEW_COUNT;
  const visibleSpecs = expanded ? validSpecs : validSpecs.slice(0, SPEC_PREVIEW_COUNT);

  return (
    <section className="mt-8 bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100" id="specifications">
      <div className="bg-indigo-50/70 px-5 sm:px-8 py-4 border-b border-indigo-100 flex items-center justify-between">
        <h2 className="text-lg sm:text-xl font-bold text-gray-800">Full Specifications</h2>
        <span className="text-xs text-indigo-600 font-semibold bg-indigo-100 px-2.5 py-1 rounded-full flex-shrink-0">
          {validSpecs.length} {validSpecs.length === 1 ? "spec" : "specs"}
        </span>
      </div>

      <div className="p-4 sm:p-8">
        <dl className="columns-2 gap-3 sm:gap-x-6 lg:columns-3">
          {visibleSpecs.map((spec, idx) => {
            const Icon = attributeIcons[spec.name.toLowerCase()];
            return (
              <div
                key={idx}
                className="break-inside-avoid mb-3 rounded-xl border border-gray-200 bg-gray-50/60 p-3 sm:p-4"
              >
                <dt className="flex items-center gap-1.5 text-gray-500 text-[10px] sm:text-xs uppercase tracking-wide font-semibold mb-1">
                  {Icon ? (
                    <Icon size={12} className="text-indigo-400 flex-shrink-0" />
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-300 flex-shrink-0" />
                  )}
                  <span>{spec.name}</span>
                </dt>
                <dd className="text-gray-900 text-xs sm:text-sm leading-relaxed">
                  {spec.value}
                </dd>
              </div>
            );
          })}
        </dl>

        {hasMore && (
          <button
            onClick={() => setExpanded((v) => !v)}
            className="mt-1 w-full sm:w-auto text-indigo-600 hover:text-indigo-800 font-medium text-sm border border-indigo-200 hover:border-indigo-400 rounded-lg px-6 py-2.5 transition"
          >
            {expanded
              ? "Show fewer specifications"
              : `View all ${validSpecs.length} specifications`}
          </button>
        )}
      </div>
    </section>
  );
};

// ── MAIN COMPONENT ──
const ProductDetailPage = ({
  product,
  vendor,
  similarProducts,
  frequentlyBought = [],
  vendorProducts,
  categories = [],
}) => {
  const router = useRouter();
  const { id } = router.query;
  const dispatch = useDispatch();

  const { cartItems } = useSelector((s) => s.cart);
  const { wishListItems } = useSelector((s) => s.wishList);
  const { userInfo } = useSelector((s) => s.user);
  const isLoggedIn = !!userInfo?._id;

  const [count, setCount] = useState(1);
  const [isInWishlist, setIsInWishlist] = useState(false);
  const [selectedImage, setSelectedImage] = useState(
    product?.images?.[0]?.url || "/default-image.jpg"
  );
  const [showReviews, setShowReviews] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [sortOrder, setSortOrder] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const reviewsPerPage = 10;

  const imageContainerRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setLightboxImage(null);
    };
    if (lightboxImage) window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxImage]);

  const availableSizes = useMemo(() => {
    if (!product?.variants) return [];
    return [...new Set(product.variants.map(v => v.size).filter(Boolean))];
  }, [product?.variants]);

  const availableColors = useMemo(() => {
    if (!product?.variants) return [];
    return [...new Set(product.variants.map(v => v.color).filter(Boolean))];
  }, [product?.variants]);

  useEffect(() => {
    if (availableSizes.length > 0 && !selectedSize) setSelectedSize(availableSizes[0]);
    if (availableColors.length > 0 && !selectedColor) setSelectedColor(availableColors[0]);
  }, [availableSizes, availableColors, selectedSize, selectedColor]);

  const matchedVariant = useMemo(() => {
    if (!product?.variants || product.variants.length === 0) return null;
    return product.variants.find(v => {
      const sizeMatch = availableSizes.length === 0 || v.size === selectedSize;
      const colorMatch = availableColors.length === 0 || v.color === selectedColor;
      return sizeMatch && colorMatch;
    });
  }, [product?.variants, selectedSize, selectedColor, availableSizes, availableColors]);

  const currentPrice = matchedVariant?.amount || parseFloat(product?.price ?? product?.discountPrice) || 0;
  const originalPrice = parseFloat(product?.compareAtPrice ?? product?.originalPrice) || 0;
  const discountPercentage =
    product?.discountPercent ||
    (originalPrice > 0 && currentPrice < originalPrice
      ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
      : 0);

  const displayStock = matchedVariant ? matchedVariant.quantity : (product?.stock || 0);
  const isOutOfStock = displayStock <= 0;

  const totalReviews = product?.reviews?.length || 0;
  const avgRating = totalReviews
    ? (product.reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1)
    : 0;

  const ratingDistribution = useMemo(() => {
    const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    if (!product?.reviews?.length) return dist;
    product.reviews.forEach((r) => {
      const rating = Math.round(r.rating);
      if (rating >= 1 && rating <= 5) dist[rating] = (dist[rating] || 0) + 1;
    });
    return dist;
  }, [product?.reviews]);

  const sortedReviews = useMemo(() => {
    if (!product?.reviews) return [];
    const copy = [...product.reviews];
    if (sortOrder === "newest") {
      return copy.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sortOrder === "highest") {
      return copy.sort((a, b) => b.rating - a.rating);
    } else if (sortOrder === "lowest") {
      return copy.sort((a, b) => a.rating - b.rating);
    }
    return copy;
  }, [product?.reviews, sortOrder]);

  const visibleReviews = useMemo(() => {
    const end = currentPage * reviewsPerPage;
    return sortedReviews.slice(0, end);
  }, [sortedReviews, currentPage, reviewsPerPage]);

  const hasMoreReviews = visibleReviews.length < sortedReviews.length;

  const loadMoreReviews = useCallback(() => {
    setCurrentPage((prev) => prev + 1);
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [sortOrder]);

  useEffect(() => {
    if (product?.images?.length) {
      setSelectedImage(product.images[0].url);
      setActiveImageIndex(0);
    }
  }, [product]);

  useEffect(() => {
    setIsInWishlist(!!wishListItems.find((item) => item._id === id));
  }, [wishListItems, id]);

  const incrementCount = () => setCount((c) => c + 1);
  const decrementCount = () => setCount((c) => (c > 1 ? c - 1 : c));

  const addToCartHandler = () => {
    if (product?.variants?.length > 0) {
      if (availableSizes.length > 0 && !selectedSize) return toast.error("Please select a size");
      if (availableColors.length > 0 && !selectedColor) return toast.error("Please select a color");
      if (!matchedVariant) return toast.error("This combination is currently unavailable");
      if (matchedVariant.quantity < count) return toast.error("Not enough variant stock!");
    } else {
      if (product.stock < count) return toast.error("Product stock limited!");
    }

    const cartVariantSku = matchedVariant?.sku || product._id;
    const exists = cartItems.find((item) => (item.variantSku || item._id) === cartVariantSku);

    if (exists) return toast.error("Item already in cart!");

    const cartPayload = {
      ...product,
      qty: count,
      price: currentPrice,
    };

    if (matchedVariant) {
      cartPayload.size = matchedVariant.size;
      cartPayload.color = matchedVariant.color;
      cartPayload.variantSku = matchedVariant.sku;
      cartPayload.stock = matchedVariant.quantity;
    }

    dispatch(addItemToCart(cartPayload));
    toast.success("Added to cart!");
  };

  const toggleWishlist = () => {
    if (isInWishlist) {
      dispatch(removeItemFromWishList(product));
      setIsInWishlist(false);
      toast.info("Removed from wishlist");
    } else {
      dispatch(addItemToWishList(product));
      setIsInWishlist(true);
      toast.success("Added to wishlist");
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: `Check out ${product.name} on AbuadSupply!`,
          url,
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Error sharing:', err);
        }
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied to clipboard!");
      } catch (err) {
        toast.error("Failed to copy link");
      }
    }
  };

  const handleImageSelect = (url, index) => {
    setSelectedImage(url);
    setActiveImageIndex(index);
    if (imageContainerRef.current) {
      imageContainerRef.current.scrollTo({ left: index * 100, behavior: 'smooth' });
    }
  };

  if (!product) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center p-8 bg-red-50 rounded-xl">
          <p className="text-red-500 text-xl font-semibold">Product not found!</p>
          <button
            onClick={() => router.push("/")}
            className="mt-4 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{product.name} | Abuad Supply</title>
        <meta name="description" content={product.description?.replace(/<[^>]*>?/gm, '').slice(0, 160) || 'Check out this product on Abuad Supply'} />
        <meta property="og:type" content="product" />
        <meta property="og:title" content={product.name} />
        <meta property="og:description" content={product.description?.replace(/<[^>]*>?/gm, '').slice(0, 160) || 'Check out this product on Abuad Supply'} />
        <meta property="og:image" content={product.images?.[0]?.url || 'https://abuadsupply.com/logo.png'} />
        <meta property="og:url" content={`https://abuadsupply.com/product/${product._id}`} />
        <meta property="og:site_name" content="Abuad Supply" />
        <meta property="product:price:amount" content={currentPrice} />
        <meta property="product:price:currency" content="NGN" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={product.name} />
        <meta name="twitter:description" content={product.description?.replace(/<[^>]*>?/gm, '').slice(0, 160) || 'Check out this product on Abuad Supply'} />
        <meta name="twitter:image" content={product.images?.[0]?.url || 'https://abuadsupply.com/logo.png'} />
      </Head>
      <div className="bg-gradient-to-b from-gray-50 to-white min-h-screen">
        <Header categories={categories} />

        <main className="container mx-auto px-4 py-6 max-w-7xl">
          {/* ── Product Main Section ── */}
          <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100">
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 p-4 md:p-8">
              {/* Left: Image Gallery */}
              <div className="lg:col-span-2">
                <div className="relative">
                  <div
                    className="relative h-80 sm:h-96 md:h-[450px] bg-gray-100 rounded-2xl overflow-hidden cursor-zoom-in group"
                    onClick={() => setLightboxImage(selectedImage)}
                  >
                    <Image
                      src={selectedImage}
                      alt={product.name}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                      sizes="(max-width: 768px) 100vw, 50vw"
                      priority
                    />
                    <div className="absolute bottom-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                      <HiOutlinePhotograph size={14} /> {activeImageIndex + 1}/{product.images?.length || 1}
                    </div>
                  </div>

                  {product.images && product.images.length > 1 && (
                    <div
                      ref={imageContainerRef}
                      className="flex gap-2 mt-3 overflow-x-auto scrollbar-hide pb-1"
                      style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                    >
                      {product.images.map((img, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleImageSelect(img.url, idx)}
                          className={`relative w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 rounded-lg overflow-hidden border-2 transition-all ${
                            selectedImage === img.url
                              ? "border-indigo-500 shadow-md"
                              : "border-gray-200 hover:border-gray-400"
                          }`}
                        >
                          <Image
                            src={img.url}
                            alt={`Thumb ${idx + 1}`}
                            fill
                            className="object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Product Info */}
              <div className="lg:col-span-3 flex flex-col">
                <div className="flex justify-between items-start gap-2">
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 leading-tight">
                    {product.name}
                  </h1>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={handleShare}
                      className="text-gray-400 hover:text-indigo-600 transition p-2 rounded-full hover:bg-indigo-50"
                      aria-label="Share"
                    >
                      <MdOutlineShare size={22} />
                    </button>
                    <button
                      onClick={toggleWishlist}
                      className="text-gray-400 hover:text-red-500 transition p-2 rounded-full hover:bg-red-50"
                      aria-label="Wishlist"
                    >
                      {isInWishlist ? (
                        <AiFillHeart size={24} className="text-red-500" />
                      ) : (
                        <AiOutlineHeart size={24} />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <Link
                    href={`/store/${typeof product.vendorId === 'object' ? product.vendorId._id : product.vendorId}`}
                    className="text-sm text-indigo-600 hover:underline flex items-center gap-1"
                  >
                    {vendor?.avatar?.url ? (
                      <Image
                        src={vendor.avatar.url}
                        alt={vendor.name}
                        width={20}
                        height={20}
                        className="rounded-full"
                      />
                    ) : (
                      <MdOutlineVerified className="text-gray-400" size={16} />
                    )}
                    {vendor?.businessName || vendor?.name || "Store"}
                    <MdOutlineVerified className="text-green-500" size={14} />
                  </Link>
                  <span className="w-px h-4 bg-gray-300" />
                  <div className="flex items-center gap-1">
                    <div className="flex">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <span key={star}>
                          {avgRating >= star ? (
                            <AiFillStar className="text-yellow-400 text-sm" />
                          ) : avgRating >= star - 0.5 ? (
                            <FaStarHalfAlt className="text-yellow-400 text-sm" />
                          ) : (
                            <AiOutlineStar className="text-yellow-400 text-sm" />
                          )}
                        </span>
                      ))}
                    </div>
                    <span className="text-xs text-gray-500">
                      ({totalReviews} {totalReviews === 1 ? "review" : "reviews"})
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-3xl font-bold text-indigo-600">
                    {formatNaira(currentPrice)}
                  </span>
                  {originalPrice > currentPrice && (
                    <span className="text-lg text-gray-400 line-through">
                      {formatNaira(originalPrice)}
                    </span>
                  )}
                  {discountPercentage > 0 && (
                    <span className="bg-red-100 text-red-700 text-xs px-2.5 py-0.5 rounded-full font-semibold">
                      -{discountPercentage}%
                    </span>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
                  <span
                    className={`font-medium ${
                      !isOutOfStock ? "text-green-600" : "text-red-600"
                    }`}
                  >
                    {!isOutOfStock
                      ? `✓ In Stock ${product.trackQuantity !== false ? `(${displayStock} left)` : ''}`
                      : "✗ Out of Stock"}
                  </span>
                  <span className="text-gray-400">|</span>
                  <span className="text-gray-600 flex items-center gap-1">
                    <MdOutlineLocalShipping size={16} /> Free Shipping
                  </span>
                </div>

                {product?.variants?.length > 0 && (
                  <div className="mt-4 space-y-4">
                    {availableSizes.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 mb-2">Size</h4>
                        <div className="flex flex-wrap gap-2">
                          {availableSizes.map(size => (
                            <button
                              key={size}
                              onClick={() => setSelectedSize(size)}
                              className={`px-4 py-1.5 text-sm border rounded-full transition ${
                                selectedSize === size
                                  ? "border-indigo-600 bg-indigo-50 text-indigo-700 font-medium"
                                  : "border-gray-300 hover:border-gray-400 text-gray-700"
                              }`}
                            >
                              {size}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {availableColors.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 mb-2">Color</h4>
                        <div className="flex flex-wrap gap-3">
                          {availableColors.map(color => {
                            const variantWithColor = product.variants.find(v => v.color === color);
                            const hex = variantWithColor?.colorHex || "#000000";
                            return (
                              <button
                                key={color}
                                onClick={() => setSelectedColor(color)}
                                className={`flex items-center gap-2 px-3 py-1.5 text-sm border rounded-full transition ${
                                  selectedColor === color
                                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                                    : "border-gray-300 hover:border-gray-400 text-gray-700"
                                }`}
                              >
                                <span
                                  className="w-4 h-4 rounded-full border border-gray-300 inline-block"
                                  style={{ backgroundColor: hex }}
                                />
                                {color}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-4 border-t pt-4">
                  <h3 className="font-semibold text-gray-700 text-sm mb-1">Description</h3>
                  <div className="relative">
                    <div
                      className={`text-gray-700 [&_*]:!text-gray-700 leading-relaxed prose prose-sm max-w-none text-sm transition-all duration-300 overflow-hidden ${
                        isDescriptionExpanded ? 'max-h-[3000px]' : 'max-h-24'
                      }`}
                      style={!isDescriptionExpanded ? { WebkitMaskImage: 'linear-gradient(to bottom, black 50%, transparent 100%)', maskImage: 'linear-gradient(to bottom, black 50%, transparent 100%)' } : {}}
                      dangerouslySetInnerHTML={{ __html: product.description }}
                    />
                    <button
                      className={`text-indigo-600 font-medium text-xs hover:text-indigo-800 focus:outline-none flex items-center gap-1 ${
                        !isDescriptionExpanded ? 'absolute bottom-0 left-0 bg-white/80 pr-2 pt-4 w-full text-left' : 'mt-2'
                      }`}
                      onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                    >
                      {isDescriptionExpanded ? "Show less" : "Read more"}
                    </button>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <div className="flex items-center border border-gray-300 rounded-full overflow-hidden">
                    <button
                      onClick={decrementCount}
                      className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 transition"
                    >
                      <FaMinus size={12} />
                    </button>
                    <span className="w-12 text-center font-medium text-sm">{count}</span>
                    <button
                      onClick={incrementCount}
                      className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 transition"
                    >
                      <FaPlus size={12} />
                    </button>
                  </div>
                  <button
                    onClick={addToCartHandler}
                    disabled={isOutOfStock}
                    className="flex-1 min-w-[140px] bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-6 rounded-full transition disabled:bg-gray-400 flex items-center justify-center gap-2 text-sm"
                  >
                    <AiOutlineShoppingCart size={18} /> Add to Cart
                  </button>
                </div>

                <div className="mt-3">
                  <button
                    onClick={() => setReportModalOpen(true)}
                    className="text-xs text-gray-400 hover:text-red-500 flex items-center gap-1 transition-colors"
                  >
                    <MdOutlineFlag size={14} /> Report
                  </button>
                </div>
                <ReportModal
                  isOpen={reportModalOpen}
                  onClose={() => setReportModalOpen(false)}
                  targetType="product"
                  targetId={product._id}
                  targetName={product.name}
                />
              </div>
            </div>
          </div>

          <ProductSpecificationsSection specifications={product.specifications} />

          {/* ── Reviews ── */}
          <div className="mt-10 bg-white rounded-3xl shadow-xl p-6 md:p-8 border border-gray-100">
            <div className="flex flex-col md:flex-row md:items-center gap-6">
              <div className="flex items-center gap-4">
                <span className="text-5xl font-bold text-indigo-600">
                  {avgRating || "—"}
                </span>
                <div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <span key={star}>
                        {avgRating >= star ? (
                          <FaStar className="text-yellow-400 text-xl" />
                        ) : avgRating >= star - 0.5 ? (
                          <FaStarHalfAlt className="text-yellow-400 text-xl" />
                        ) : (
                          <FaRegStar className="text-gray-300 text-xl" />
                        )}
                      </span>
                    ))}
                  </div>
                  <span className="text-sm text-gray-500">
                    {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
                  </span>
                </div>
              </div>

              <div className="flex-1 space-y-1">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = ratingDistribution[star] || 0;
                  const percentage = totalReviews ? (count / totalReviews) * 100 : 0;
                  return (
                    <div key={star} className="flex items-center gap-2 text-xs">
                      <span className="w-6 text-gray-600">{star}★</span>
                      <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 rounded-full transition-all duration-300"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="w-8 text-gray-500 text-xs">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between mt-6 pt-4 border-t border-gray-100 gap-3">
              <button
                onClick={() => setShowReviews(!showReviews)}
                className="text-indigo-600 hover:text-indigo-800 font-medium text-sm flex items-center gap-1"
              >
                {showReviews ? "Hide Reviews" : "Show Reviews"} ({totalReviews})
              </button>

              <div className="flex items-center gap-2">
                {showReviews && totalReviews > 0 && (
                  <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="newest">Newest</option>
                    <option value="highest">Highest</option>
                    <option value="lowest">Lowest</option>
                  </select>
                )}
                <Link
                  href="/user/reviews"
                  className="bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-medium px-4 py-1.5 rounded-lg transition"
                >
                  Write a Review
                </Link>
              </div>
            </div>

            {showReviews && (
              <div className="mt-4">
                {visibleReviews.length > 0 ? (
                  <>
                    <div className="space-y-6">
                      {visibleReviews.map((review, index) => (
                        <div
                          key={review._id || index}
                          className="border-b border-gray-100 pb-6 last:border-0"
                        >
                          <div className="flex items-start gap-4">
                            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-semibold flex-shrink-0 relative">
                              {getInitials(review.user?.name || "U")}
                              {review.isVerifiedPurchase && (
                                <FaCheckCircle className="absolute -bottom-1 -right-1 text-green-500 bg-white rounded-full" size={14} />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center justify-between gap-1">
                                <div>
                                  <p className="font-medium text-gray-800 text-sm flex items-center gap-2">
                                    {review.user?.name || "Anonymous"}
                                    {review.isVerifiedPurchase && (
                                      <span className="text-green-600 text-xs flex items-center gap-0.5 bg-green-50 px-2 py-0.5 rounded-full">
                                        <FaCheckCircle size={10} /> Verified
                                      </span>
                                    )}
                                  </p>
                                  <div className="flex items-center gap-0.5 mt-0.5">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                      <span key={star}>
                                        {review.rating >= star ? (
                                          <FaStar className="text-yellow-400 text-xs" />
                                        ) : (
                                          <FaRegStar className="text-gray-300 text-xs" />
                                        )}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                                <span className="text-xs text-gray-400">
                                  {formatDate(review.createdAt)}
                                </span>
                              </div>
                              {review.comment && (
                                <p className="text-gray-600 mt-1 text-sm leading-relaxed">
                                  {review.comment}
                                </p>
                              )}
                              {review.images && review.images.length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-2">
                                  {review.images.map((img, idx) => (
                                    <div
                                      key={idx}
                                      onClick={() => setLightboxImage(img.url)}
                                      className="relative w-14 h-14 rounded-lg overflow-hidden border border-gray-200 bg-gray-50 cursor-pointer hover:opacity-90 transition"
                                    >
                                      <Image
                                        src={img.url}
                                        alt={`Review image ${idx + 1}`}
                                        fill
                                        className="object-cover"
                                        sizes="56px"
                                      />
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {hasMoreReviews && (
                      <div className="mt-6 text-center">
                        <button
                          onClick={loadMoreReviews}
                          className="text-indigo-600 hover:text-indigo-800 font-medium text-sm border border-indigo-200 hover:border-indigo-400 rounded-lg px-6 py-2 transition"
                        >
                          Load More Reviews ({visibleReviews.length} of {sortedReviews.length})
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-gray-500 text-center py-6 text-sm">
                    No reviews yet. Be the first!
                  </p>
                )}
              </div>
            )}
          </div>

          {/* ── Frequently Bought ── */}
          {frequentlyBought.length > 0 && (
            <ScrollableRow title="Frequently Bought Together">
              {frequentlyBought.map((p) => (
                <div key={p._id} className="w-44 sm:w-56 flex-shrink-0">
                  <ProductCard product={p} />
                </div>
              ))}
            </ScrollableRow>
          )}

          {/* ── You May Also Like ── */}
          {similarProducts.length > 0 && (
            <ScrollableRow title="You May Also Like">
              {similarProducts.map((p) => (
                <div key={p._id} className="w-44 sm:w-56 flex-shrink-0">
                  <ProductCard product={p} />
                </div>
              ))}
            </ScrollableRow>
          )}

          {/* ── More from this store ── */}
          {vendorProducts.length > 0 && (
            <ScrollableRow title="More from this store">
              {vendorProducts.map((p) => (
                <div key={p._id} className="w-44 sm:w-56 flex-shrink-0">
                  <ProductCard product={p} isMoreFromSeller />
                </div>
              ))}
            </ScrollableRow>
          )}
        </main>

        {/* Lightbox */}
        {lightboxImage && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
            onClick={() => setLightboxImage(null)}
          >
            <div className="relative max-w-4xl max-h-[90vh] w-full h-full flex items-center justify-center">
              <button
                onClick={() => setLightboxImage(null)}
                className="absolute top-4 right-4 z-50 text-white bg-black/50 hover:bg-black/80 rounded-full p-2 transition focus:outline-none"
                aria-label="Close lightbox"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <div className="relative w-full h-full" onClick={(e) => e.stopPropagation()}>
                <Image
                  src={lightboxImage}
                  alt="Expanded view"
                  fill
                  className="object-contain"
                  sizes="100vw"
                />
              </div>
            </div>
          </div>
        )}

        <Footer />
      </div>
    </>
  );
};

// ── SERVER SIDE PROPS ──
export async function getServerSideProps({ params }) {
  const { id } = params;
  const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  try {
    const productRes = await axios.get(`${baseURL}/api/products/${id}`).catch(() => null);
    if (!productRes?.data?.product) {
      const saleRes = await axios.get(`${baseURL}/api/sales/${id}`).catch(() => null);
      if (saleRes?.data?.sale) {
        return {
          redirect: {
            destination: `/deals/${id}`,
            permanent: false,
          },
        };
      }
      return { notFound: true };
    }
    const product = productRes.data.product;

    let vendor = null;
    const vendorIdStr = typeof product.vendorId === 'object' && product.vendorId._id
      ? product.vendorId._id.toString()
      : product.vendorId;

    if (product.vendorId) {
      if (typeof product.vendorId === 'object' && product.vendorId.name) {
        vendor = product.vendorId;
      } else {
        try {
          const vendorRes = await axios.get(`${baseURL}/api/vendors/${vendorIdStr}`);
          vendor = vendorRes.data.vendor || null;
        } catch (err) {
          console.error("Failed to fetch vendor:", err);
        }
      }
    }

    const [similarProductsRes, frequentlyBoughtRes, vendorProductsRes, categoriesRes] = await Promise.all([
      axios
        .get(`${baseURL}/api/products`, { params: { subSubCategory: product.subSubCategory } })
        .catch(() => null),
      axios.get(`${baseURL}/api/products/frequently-bought/${id}`).catch(() => null),
      axios.get(`${baseURL}/api/products/${vendorIdStr}/products`).catch(() => null),
      axios.get(`${baseURL}/api/categories`).catch(() => null),
    ]);

    return {
      props: {
        product,
        vendor,
        similarProducts: similarProductsRes?.data?.products || [],
        frequentlyBought: frequentlyBoughtRes?.data?.products || [],
        vendorProducts: vendorProductsRes?.data?.products || [],
        categories: categoriesRes?.data?.categories || [],
      },
    };
  } catch (error) {
    console.error("SSR error:", error);
    return { notFound: true };
  }
}

export default ProductDetailPage;