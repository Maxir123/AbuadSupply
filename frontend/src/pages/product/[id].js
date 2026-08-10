// pages/product/[id].js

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
  FaTag,
  FaRuler,
  FaPalette,
  FaCogs,
  FaBuilding,
  FaUser,
  FaLayerGroup,
  FaCalendarAlt,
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
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white/90 hover:bg-white shadow-lg rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-0 focus:outline-none hidden sm:block"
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
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/90 hover:bg-white shadow-lg rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity focus:outline-none hidden sm:block"
          aria-label="Scroll right"
        >
          <FaChevronRight className="text-gray-600 text-sm" />
        </button>
      </div>
    </div>
  );
};

// ── Attribute Icons ──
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

// ── Specifications — Fixed Grid Layout & Show More/Less ──
const ProductSpecifications = ({ specifications }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!specifications || specifications.length === 0) return null;

  const validSpecs = specifications.filter((spec) => spec.name && spec.value);
  if (validSpecs.length === 0) return null;

  const visibleSpecs = isExpanded ? validSpecs : validSpecs.slice(0, 6);
  const hasMore = validSpecs.length > 6;

  return (
    <div className="mt-8 bg-gray-50/50 rounded-2xl p-4 sm:p-6 border border-gray-100" id="specifications">
      <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
        <span className="border-l-4 border-indigo-500 pl-3">Specifications</span>
      </h3>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        {visibleSpecs.map((spec, idx) => {
          const Icon = attributeIcons[spec.name.toLowerCase()];
          return (
            <div
              key={idx}
              className="flex flex-col p-4 bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow"
            >
              <dt className="flex items-center gap-2 text-gray-500 text-xs uppercase tracking-wider font-semibold mb-2">
                {Icon ? (
                  <Icon size={14} className="text-indigo-500 flex-shrink-0" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-indigo-300 flex-shrink-0" />
                )}
                <span className="truncate">{spec.name}</span>
              </dt>
              <dd className="text-gray-900 text-sm leading-relaxed break-words break-all sm:break-normal">
                {spec.value}
              </dd>
            </div>
          );
        })}
      </dl>

      {hasMore && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="mt-5 w-full py-2.5 text-sm font-semibold text-indigo-600 bg-indigo-50 rounded-xl hover:bg-indigo-100 transition-colors flex items-center justify-center gap-2"
        >
          {isExpanded ? "Show Less" : `Show ${validSpecs.length - 6} More Specifications`}
        </button>
      )}
    </div>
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
    return [...new Set(product.variants.map((v) => v.size).filter(Boolean))];
  }, [product?.variants]);

  const availableColors = useMemo(() => {
    if (!product?.variants) return [];
    return [...new Set(product.variants.map((v) => v.color).filter(Boolean))];
  }, [product?.variants]);

  useEffect(() => {
    if (availableSizes.length > 0 && !selectedSize) setSelectedSize(availableSizes[0]);
    if (availableColors.length > 0 && !selectedColor) setSelectedColor(availableColors[0]);
  }, [availableSizes, availableColors, selectedSize, selectedColor]);

  const matchedVariant = useMemo(() => {
    if (!product?.variants || product.variants.length === 0) return null;
    return product.variants.find((v) => {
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

  const displayStock = matchedVariant ? matchedVariant.quantity : product?.stock || 0;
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
        if (err.name !== "AbortError") {
          console.error("Error sharing:", err);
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
      imageContainerRef.current.scrollTo({ left: index * 100, behavior: "smooth" });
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
        <meta
          name="description"
          content={product.description?.replace(/<[^>]*>?/gm, "").slice(0, 160) || "Check out this product on Abuad Supply"}
        />
        <meta property="og:type" content="product" />
        <meta property="og:title" content={product.name} />
        <meta
          property="og:description"
          content={product.description?.replace(/<[^>]*>?/gm, "").slice(0, 160) || "Check out this product on Abuad Supply"}
        />
        <meta property="og:image" content={product.images?.[0]?.url || "https://abuadsupply.com/logo.png"} />
        <meta property="og:url" content={`https://abuadsupply.com/product/${product._id}`} />
        <meta property="og:site_name" content="Abuad Supply" />
        <meta property="product:price:amount" content={currentPrice} />
        <meta property="product:price:currency" content="NGN" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={product.name} />
        <meta
          name="twitter:description"
          content={product.description?.replace(/<[^>]*>?/gm, "").slice(0, 160) || "Check out this product on Abuad Supply"}
        />
        <meta name="twitter:image" content={product.images?.[0]?.url || "https://abuadsupply.com/logo.png"} />
      </Head>
      
      <div className="bg-gradient-to-b from-gray-50 to-white min-h-screen">
        <Header categories={categories} />

        <main className="container mx-auto px-3 sm:px-4 py-6 max-w-7xl">
          {/* ── Product Main Section ── */}
          <div className="bg-white rounded-[2rem] shadow-xl shadow-gray-200/50 overflow-hidden border border-gray-100">
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 p-4 sm:p-6 md:p-8 lg:p-10">
              
              {/* Left: Image Gallery */}
              <div className="lg:col-span-2">
                <div className="relative sticky top-6">
                  <div
                    className="relative h-[70vw] sm:h-96 md:h-[450px] bg-gray-50 rounded-2xl overflow-hidden cursor-zoom-in group border border-gray-100"
                    onClick={() => setLightboxImage(selectedImage)}
                  >
                    <Image
                      src={selectedImage}
                      alt={product.name}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                      sizes="(max-width: 768px) 100vw, 50vw"
                      priority
                    />
                    <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-lg">
                      <HiOutlinePhotograph size={16} /> {activeImageIndex + 1}/{product.images?.length || 1}
                    </div>
                  </div>

                  {product.images && product.images.length > 1 && (
                    <div
                      ref={imageContainerRef}
                      className="flex gap-3 mt-4 overflow-x-auto scrollbar-hide pb-2 snap-x"
                      style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                    >
                      {product.images.map((img, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleImageSelect(img.url, idx)}
                          className={`relative w-20 h-20 flex-shrink-0 snap-start rounded-xl overflow-hidden border-2 transition-all duration-300 ${
                            selectedImage === img.url
                              ? "border-indigo-600 shadow-md scale-100 opacity-100"
                              : "border-gray-200 hover:border-gray-400 opacity-70 hover:opacity-100 scale-95"
                          }`}
                        >
                          <Image src={img.url} alt={`Thumb ${idx + 1}`} fill className="object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Product Info */}
              <div className="lg:col-span-3 flex flex-col">
                <div className="flex justify-between items-start gap-4">
                  <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 leading-tight break-words pr-2">
                    {product.name}
                  </h1>
                  <div className="flex items-center gap-1 shrink-0 bg-gray-50 rounded-full p-1 border border-gray-100">
                    <button
                      onClick={handleShare}
                      className="text-gray-500 hover:text-indigo-600 transition p-2.5 rounded-full hover:bg-white hover:shadow-sm"
                      aria-label="Share"
                    >
                      <MdOutlineShare size={20} />
                    </button>
                    <button
                      onClick={toggleWishlist}
                      className="text-gray-500 hover:text-red-500 transition p-2.5 rounded-full hover:bg-white hover:shadow-sm"
                      aria-label="Wishlist"
                    >
                      {isInWishlist ? (
                        <AiFillHeart size={20} className="text-red-500" />
                      ) : (
                        <AiOutlineHeart size={20} />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 mt-3">
                  <Link
                    href={`/store/${typeof product.vendorId === "object" ? product.vendorId._id : product.vendorId}`}
                    className="text-sm font-medium text-indigo-600 hover:text-indigo-800 transition-colors flex items-center gap-1.5 bg-indigo-50 px-3 py-1.5 rounded-full"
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
                      <MdOutlineVerified className="text-indigo-500" size={16} />
                    )}
                    {vendor?.businessName || vendor?.name || "Store"}
                    <MdOutlineVerified className="text-blue-500" size={14} />
                  </Link>
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-300" />
                  <div className="flex items-center gap-1.5">
                    <div className="flex">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <span key={star}>
                          {avgRating >= star ? (
                            <AiFillStar className="text-yellow-400 text-base" />
                          ) : avgRating >= star - 0.5 ? (
                            <FaStarHalfAlt className="text-yellow-400 text-base" />
                          ) : (
                            <AiOutlineStar className="text-yellow-400 text-base" />
                          )}
                        </span>
                      ))}
                    </div>
                    <span className="text-sm font-medium text-gray-500">
                      ({totalReviews} {totalReviews === 1 ? "review" : "reviews"})
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-2">
                  <span className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
                    {formatNaira(currentPrice)}
                  </span>
                  {originalPrice > currentPrice && (
                    <span className="text-lg sm:text-xl font-medium text-gray-400 line-through">
                      {formatNaira(originalPrice)}
                    </span>
                  )}
                  {discountPercentage > 0 && (
                    <span className="bg-red-100 text-red-700 text-sm px-3 py-1 rounded-full font-bold shadow-sm">
                      -{discountPercentage}%
                    </span>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-4 text-sm bg-gray-50/80 p-3 rounded-xl border border-gray-100 w-max max-w-full">
                  <span
                    className={`font-semibold flex items-center gap-1 ${
                      !isOutOfStock ? "text-emerald-600" : "text-red-600"
                    }`}
                  >
                    {!isOutOfStock ? (
                      <>
                        <FaCheckCircle size={14} /> In Stock{" "}
                        {product.trackQuantity !== false && (
                          <span className="text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full text-xs ml-1">
                            {displayStock} left
                          </span>
                        )}
                      </>
                    ) : (
                      "✗ Out of Stock"
                    )}
                  </span>
                  <span className="w-px h-4 bg-gray-300" />
                  <span className="text-gray-700 font-medium flex items-center gap-1.5">
                    <MdOutlineLocalShipping className="text-gray-400" size={18} /> Free Shipping
                  </span>
                </div>

                {product?.variants?.length > 0 && (
                  <div className="mt-6 space-y-5">
                    {availableSizes.length > 0 && (
                      <div>
                        <h4 className="text-sm font-bold text-gray-800 uppercase tracking-wide mb-3">Select Size</h4>
                        <div className="flex flex-wrap gap-2">
                          {availableSizes.map((size) => (
                            <button
                              key={size}
                              onClick={() => setSelectedSize(size)}
                              className={`px-5 py-2 text-sm font-medium border rounded-xl transition-all duration-200 ${
                                selectedSize === size
                                  ? "border-indigo-600 bg-indigo-600 text-white shadow-md shadow-indigo-200"
                                  : "border-gray-200 hover:border-gray-400 text-gray-700 bg-white"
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
                        <h4 className="text-sm font-bold text-gray-800 uppercase tracking-wide mb-3">Select Color</h4>
                        <div className="flex flex-wrap gap-3">
                          {availableColors.map((color) => {
                            const variantWithColor = product.variants.find((v) => v.color === color);
                            const hex = variantWithColor?.colorHex || "#000000";
                            return (
                              <button
                                key={color}
                                onClick={() => setSelectedColor(color)}
                                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border rounded-xl transition-all duration-200 ${
                                  selectedColor === color
                                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-100"
                                    : "border-gray-200 hover:border-gray-400 text-gray-700 bg-white"
                                }`}
                              >
                                <span
                                  className="w-4 h-4 rounded-full shadow-inner inline-block"
                                  style={{ backgroundColor: hex, border: "1px solid rgba(0,0,0,0.1)" }}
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

                {/* ── Add to Cart & Quantities ── */}
                <div className="mt-8 flex flex-col sm:flex-row items-center gap-4">
                  <div className="flex w-full sm:w-auto items-center justify-between border border-gray-300 rounded-2xl overflow-hidden h-14 bg-white">
                    <button
                      onClick={decrementCount}
                      className="px-5 h-full bg-gray-50 hover:bg-gray-100 text-gray-700 transition flex items-center justify-center"
                    >
                      <FaMinus size={12} />
                    </button>
                    <span className="w-14 text-center font-bold text-lg text-gray-800">{count}</span>
                    <button
                      onClick={incrementCount}
                      className="px-5 h-full bg-gray-50 hover:bg-gray-100 text-gray-700 transition flex items-center justify-center"
                    >
                      <FaPlus size={12} />
                    </button>
                  </div>
                  <button
                    onClick={addToCartHandler}
                    disabled={isOutOfStock}
                    className="w-full sm:flex-1 h-14 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold rounded-2xl transition-all duration-200 disabled:bg-gray-400 disabled:active:scale-100 flex items-center justify-center gap-2 text-base shadow-lg shadow-indigo-200"
                  >
                    <AiOutlineShoppingCart size={22} /> Add to Cart
                  </button>
                </div>

                <div className="mt-8 pt-6 border-t border-gray-100">
                  <h3 className="text-lg font-bold text-gray-800 mb-3">Product Description</h3>
                  <div className="relative bg-white rounded-2xl border border-gray-50 p-1">
                    <div
                      className={`text-gray-600 [&_*]:!text-gray-600 leading-relaxed prose prose-sm max-w-none transition-all duration-500 overflow-hidden break-words ${
                        isDescriptionExpanded ? "max-h-[3000px]" : "max-h-32"
                      }`}
                      style={
                        !isDescriptionExpanded
                          ? { WebkitMaskImage: "linear-gradient(to bottom, black 40%, transparent 100%)", maskImage: "linear-gradient(to bottom, black 40%, transparent 100%)" }
                          : {}
                      }
                      dangerouslySetInnerHTML={{ __html: product.description }}
                    />
                    <button
                      className={`font-semibold text-sm focus:outline-none flex items-center gap-1 transition-colors ${
                        !isDescriptionExpanded
                          ? "absolute bottom-0 left-0 bg-gradient-to-t from-white via-white/90 to-transparent pt-8 pb-1 w-full text-center justify-center text-indigo-600 hover:text-indigo-800"
                          : "mt-4 text-indigo-600 hover:text-indigo-800"
                      }`}
                      onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                    >
                      {isDescriptionExpanded ? "Show less" : "Read full description"}
                    </button>
                  </div>
                </div>

                {/* ─── Specifications ─── */}
                <ProductSpecifications specifications={product.specifications} />

                <div className="mt-8 flex justify-end">
                  <button
                    onClick={() => setReportModalOpen(true)}
                    className="text-xs font-medium text-gray-400 hover:text-red-500 hover:bg-red-50 px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-colors"
                  >
                    <MdOutlineFlag size={16} /> Report this product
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

          {/* ── Reviews ── */}
          <div className="mt-10 bg-white rounded-3xl shadow-xl shadow-gray-200/50 p-6 md:p-10 border border-gray-100">
            <h3 className="text-2xl font-bold text-gray-800 mb-8">Customer Reviews</h3>
            <div className="flex flex-col md:flex-row md:items-center gap-8 bg-gray-50 p-6 rounded-2xl border border-gray-100">
              <div className="flex flex-col items-center justify-center min-w-[150px]">
                <span className="text-6xl font-extrabold text-gray-900 tracking-tighter">
                  {avgRating || "0.0"}
                </span>
                <div className="flex items-center gap-1 mt-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span key={star}>
                      {avgRating >= star ? (
                        <FaStar className="text-yellow-400 text-lg" />
                      ) : avgRating >= star - 0.5 ? (
                        <FaStarHalfAlt className="text-yellow-400 text-lg" />
                      ) : (
                        <FaRegStar className="text-gray-300 text-lg" />
                      )}
                    </span>
                  ))}
                </div>
                <span className="text-sm font-medium text-gray-500 mt-2">
                  Based on {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
                </span>
              </div>

              <div className="flex-1 space-y-2 border-l-0 md:border-l border-gray-200 md:pl-8">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = ratingDistribution[star] || 0;
                  const percentage = totalReviews ? (count / totalReviews) * 100 : 0;
                  return (
                    <div key={star} className="flex items-center gap-3 text-sm font-medium">
                      <span className="w-8 text-gray-600 flex items-center justify-end gap-1">{star} <FaStar className="text-yellow-400 text-xs"/></span>
                      <div className="flex-1 h-2.5 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-yellow-400 rounded-full transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="w-10 text-gray-500 text-xs text-right">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between mt-8 gap-4">
              <button
                onClick={() => setShowReviews(!showReviews)}
                className="text-indigo-600 bg-indigo-50 hover:bg-indigo-100 font-semibold px-4 py-2 rounded-xl text-sm flex items-center gap-2 transition-colors"
              >
                {showReviews ? "Hide Reviews" : `Read All Reviews (${totalReviews})`}
              </button>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                {showReviews && totalReviews > 0 && (
                  <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="text-sm font-medium border border-gray-200 rounded-xl px-4 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 flex-1 sm:flex-none"
                  >
                    <option value="newest">Newest First</option>
                    <option value="highest">Highest Rating</option>
                    <option value="lowest">Lowest Rating</option>
                  </select>
                )}
                <Link
                  href="/user/reviews"
                  className="bg-gray-900 hover:bg-black text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors shadow-md flex-1 sm:flex-none text-center"
                >
                  Write a Review
                </Link>
              </div>
            </div>

            {showReviews && (
              <div className="mt-8">
                {visibleReviews.length > 0 ? (
                  <>
                    <div className="space-y-8">
                      {visibleReviews.map((review, index) => (
                        <div
                          key={review._id || index}
                          className="border-b border-gray-100 pb-8 last:border-0 last:pb-0"
                        >
                          <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-lg flex-shrink-0 relative shadow-inner">
                              {getInitials(review.user?.name || "U")}
                              {review.isVerifiedPurchase && (
                                <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow-sm">
                                  <FaCheckCircle className="text-emerald-500" size={14} />
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                                <h4 className="font-bold text-gray-900 text-base flex items-center gap-2">
                                  {review.user?.name || "Anonymous"}
                                  {review.isVerifiedPurchase && (
                                    <span className="text-emerald-700 text-[10px] uppercase font-bold tracking-wider flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                                      <FaCheckCircle size={10} /> Verified Purchase
                                    </span>
                                  )}
                                </h4>
                                <span className="text-xs font-medium text-gray-400">
                                  {formatDate(review.createdAt)}
                                </span>
                              </div>
                              <div className="flex items-center gap-0.5 mb-3">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <span key={star}>
                                    {review.rating >= star ? (
                                      <FaStar className="text-yellow-400 text-sm" />
                                    ) : (
                                      <FaRegStar className="text-gray-300 text-sm" />
                                    )}
                                  </span>
                                ))}
                              </div>
                              {review.comment && (
                                <p className="text-gray-700 text-sm leading-relaxed break-words bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                                  {review.comment}
                                </p>
                              )}
                              {review.images && review.images.length > 0 && (
                                <div className="flex flex-wrap gap-3 mt-4">
                                  {review.images.map((img, idx) => (
                                    <div
                                      key={idx}
                                      onClick={() => setLightboxImage(img.url)}
                                      className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-gray-200 bg-gray-50 cursor-pointer hover:opacity-90 hover:shadow-md transition-all"
                                    >
                                      <Image src={img.url} alt={`Review image ${idx + 1}`} fill className="object-cover" sizes="80px" />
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
                      <div className="mt-8 text-center">
                        <button
                          onClick={loadMoreReviews}
                          className="text-gray-700 hover:text-gray-900 font-semibold text-sm bg-white border border-gray-300 hover:bg-gray-50 rounded-xl px-8 py-3 transition-colors shadow-sm"
                        >
                          Load More Reviews ({visibleReviews.length} of {sortedReviews.length})
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-12 bg-gray-50 rounded-2xl border border-gray-100 border-dashed">
                    <p className="text-gray-500 font-medium mb-4">No reviews yet. Be the first to review this product!</p>
                    <Link
                      href="/user/reviews"
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-6 py-2.5 rounded-xl transition-colors shadow-md inline-block"
                    >
                      Write a Review
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── Frequently Bought ── */}
          {frequentlyBought.length > 0 && (
            <ScrollableRow title="Frequently Bought Together">
              {frequentlyBought.map((p) => (
                <div key={p._id} className="w-44 sm:w-56 flex-shrink-0 snap-start">
                  <ProductCard product={p} />
                </div>
              ))}
            </ScrollableRow>
          )}

          {/* ── You May Also Like ── */}
          {similarProducts.length > 0 && (
            <ScrollableRow title="You May Also Like">
              {similarProducts.map((p) => (
                <div key={p._id} className="w-44 sm:w-56 flex-shrink-0 snap-start">
                  <ProductCard product={p} />
                </div>
              ))}
            </ScrollableRow>
          )}

          {/* ── More from this store ── */}
          {vendorProducts.length > 0 && (
            <ScrollableRow title="More from this store">
              {vendorProducts.map((p) => (
                <div key={p._id} className="w-44 sm:w-56 flex-shrink-0 snap-start">
                  <ProductCard product={p} isMoreFromSeller />
                </div>
              ))}
            </ScrollableRow>
          )}
        </main>

        {/* Lightbox */}
        {lightboxImage && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 sm:p-8 backdrop-blur-sm transition-opacity"
            onClick={() => setLightboxImage(null)}
          >
            <div className="relative w-full max-w-5xl h-full flex items-center justify-center">
              <button
                onClick={() => setLightboxImage(null)}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 z-50 text-white bg-black/50 hover:bg-white/20 rounded-full p-3 transition-colors focus:outline-none"
                aria-label="Close lightbox"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 sm:h-8 sm:w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <div className="relative w-full h-[85vh]" onClick={(e) => e.stopPropagation()}>
                <Image
                  src={lightboxImage}
                  alt="Expanded view"
                  fill
                  className="object-contain"
                  sizes="100vw"
                  priority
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
    const vendorIdStr = typeof product.vendorId === "object" && product.vendorId._id
      ? product.vendorId._id.toString()
      : product.vendorId;

    if (product.vendorId) {
      if (typeof product.vendorId === "object" && product.vendorId.name) {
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