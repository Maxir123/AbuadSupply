// pages/product/[id].js – full component with paginated reviews (mobile‑optimised)

import React, { useEffect, useState, useMemo, useCallback } from "react";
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
} from "react-icons/fa";
import { MdOutlineVerified, MdOutlineLocalShipping, MdOutlineFlag } from "react-icons/md";
import { FiImage, FiShare2 } from "react-icons/fi";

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

// ── Scrollable Row – compact on mobile ──
const ScrollableRow = ({ title, children }) => {
  const scrollRef = React.useRef(null);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const scrollAmount =
        direction === "left" ? scrollLeft - clientWidth : scrollLeft + clientWidth;
      scrollRef.current.scrollTo({ left: scrollAmount, behavior: "smooth" });
    }
  };

  return (
    <div className="relative">
      {title && <h2 className="text-sm sm:text-xl font-bold mb-2 sm:mb-4">{title}</h2>}
      <div className="relative group">
        <button
          onClick={() => scroll("left")}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 hover:bg-white shadow-md rounded-full p-1.5 sm:p-2 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-0"
          aria-label="Scroll left"
        >
          <FaChevronLeft className="text-gray-700 text-sm md:text-xs sm:text-base" />
        </button>
        <div
          ref={scrollRef}
          className="flex gap-2 sm:gap-4 overflow-x-auto scrollbar-hide scroll-smooth pb-1 sm:pb-2"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {children}
        </div>
        <button
          onClick={() => scroll("right")}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 hover:bg-white shadow-md rounded-full p-1.5 sm:p-2 opacity-0 group-hover:opacity-100 transition-opacity"
          aria-label="Scroll right"
        >
          <FaChevronRight className="text-gray-700 text-sm md:text-xs sm:text-base" />
        </button>
      </div>
    </div>
  );
};

// ── Attributes ──
import {
  FaTag,
  FaRuler,
  FaPalette,
  FaCogs,
  FaCar,
  FaClock,
  FaGasPump,
  FaMapMarkerAlt,
  FaBed,
  FaBath,
  FaBook,
  FaBuilding,
  FaBriefcase,
  FaMoneyBillWave,
  FaUser,
  FaLayerGroup,
  FaMap,
  FaCalendarAlt,
  FaVial,
} from "react-icons/fa";

const attributeIcons = {
  brand: FaTag,
  size: FaRuler,
  color: FaPalette,
  material: FaCogs,
  gender: FaUser,
  model: FaCar,
  make: FaCar,
  year: FaClock,
  mileage: FaMapMarkerAlt,
  fuelType: FaGasPump,
  warranty: FaCalendarAlt,
  condition: FaCogs,
  processor: FaCogs,
  memory: FaLayerGroup,
  storage: FaLayerGroup,
  display: FaRuler,
  propertyType: FaBuilding,
  location: FaMap,
  bedrooms: FaBed,
  bathrooms: FaBath,
  area: FaRuler,
  author: FaUser,
  publisher: FaBuilding,
  genre: FaBook,
  format: FaBook,
  language: FaBook,
  roomType: FaBuilding,
  type: FaTag,
  expiryDate: FaCalendarAlt,
  ingredients: FaVial,
  jobType: FaBriefcase,
  salary: FaMoneyBillWave,
  experienceLevel: FaUser,
  industry: FaCogs,
};

const ProductSpecifications = ({ specifications }) => {
  if (!specifications || specifications.length === 0) return null;
  return (
    <div className="mt-4 sm:mt-6">
      <h3 className="font-bold text-gray-900 text-sm md:text-base sm:text-lg mb-3">Specifications</h3>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
        {specifications.map((spec, idx) => {
          if (!spec.name || !spec.value) return null;
          const Icon = attributeIcons[spec.name.toLowerCase()];
          return (
            <div key={idx} className="bg-gray-50 hover:bg-gray-100 transition-colors rounded-xl p-2.5 sm:p-3 border border-gray-200/60 flex flex-col justify-start">
              <div className="flex items-center gap-1.5 mb-1 sm:mb-1.5 text-gray-500">
                {Icon && <Icon size={12} className="opacity-80" />}
                <span className="font-semibold text-[9px] sm:text-[11px] uppercase tracking-wider">
                  {spec.name}
                </span>
              </div>
              <span className="text-gray-900 font-medium text-xs sm:text-sm leading-snug break-words">
                {spec.value}
              </span>
            </div>
          );
        })}
      </div>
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
  const reviewsPerPage = 10;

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

  // Pre-select the first available variant options if none selected yet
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
    if (product?.images?.length) setSelectedImage(product.images[0].url);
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
      price: currentPrice, // override with variant price if any
    };

    if (matchedVariant) {
      cartPayload.size = matchedVariant.size;
      cartPayload.color = matchedVariant.color;
      cartPayload.variantSku = matchedVariant.sku;
      cartPayload.stock = matchedVariant.quantity; // use variant stock for cart limits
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
    const shareData = {
      title: product.name,
      text: `Check out ${product.name} on AbuadSupply!`,
      url: url,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Error sharing:', err);
        }
      }
    } else {
      // Fallback to clipboard
      try {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied to clipboard!");
      } catch (err) {
        toast.error("Failed to copy link");
      }
    }
  };

  // Out of stock logic replaced by isOutOfStock above

  if (!product) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center p-6 sm:p-8 bg-red-50 rounded-lg">
          <p className="text-red-500 text-lg sm:text-xl font-semibold">Product not found!</p>
          <button
            onClick={() => router.push("/")}
            className="mt-3 sm:mt-4 bg-blue-600 text-white px-3 sm:px-4 py-1.5 md:py-1.5 sm:py-2 rounded text-sm sm:text-base"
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
        
        {/* Open Graph / Facebook / WhatsApp */}
        <meta property="og:type" content="product" />
        <meta property="og:title" content={product.name} />
        <meta property="og:description" content={product.description?.replace(/<[^>]*>?/gm, '').slice(0, 160) || 'Check out this product on Abuad Supply'} />
        <meta property="og:image" content={product.images?.[0]?.url || 'https://abuadsupply.com/logo.png'} />
        <meta property="og:url" content={`https://abuadsupply.com/product/${product._id}`} />
        <meta property="og:site_name" content="Abuad Supply" />
        
        {/* Product Price Tags for rich previews */}
        <meta property="product:price:amount" content={currentPrice} />
        <meta property="product:price:currency" content="NGN" />

        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={product.name} />
        <meta name="twitter:description" content={product.description?.replace(/<[^>]*>?/gm, '').slice(0, 160) || 'Check out this product on Abuad Supply'} />
        <meta name="twitter:image" content={product.images?.[0]?.url || 'https://abuadsupply.com/logo.png'} />
      </Head>
      <div className="bg-gray-50 min-h-screen">
        <Header categories={categories} />

        <main className="container mx-auto px-2 sm:px-4 py-4 sm:py-8 max-w-7xl">
          {/* ── Product Main Section ── */}
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 p-3 sm:p-6 lg:p-8">
              {/* Left - Image Gallery */}
              <div>
                <div className="relative h-56 sm:h-64 md:h-80 lg:h-96 bg-gray-100 rounded-xl overflow-hidden mb-3 sm:mb-4">
                  <Image
                    src={selectedImage}
                    alt={product.name}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 50vw"
                    priority
                  />
                </div>
                <div className="flex gap-2 sm:gap-3 overflow-x-auto pb-1 sm:pb-2">
                  {product.images?.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImage(img.url)}
                      className={`relative w-14 h-14 sm:w-20 sm:h-20 flex-shrink-0 rounded-lg overflow-hidden border-2 ${
                        selectedImage === img.url
                          ? "border-blue-500"
                          : "border-gray-200"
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
              </div>

              {/* Right - Product Info */}
              <div className="flex flex-col">
                <div className="flex justify-between items-start">
                  <h1 className="text-lg sm:text-2xl md:text-3xl font-bold text-gray-800 leading-tight flex-1 mr-2">
                    {product.name}
                  </h1>
                  <div className="flex items-center gap-1 sm:gap-2">
                    <button
                      onClick={handleShare}
                      className="text-gray-500 hover:text-blue-500 hover:scale-110 transition p-1 sm:p-2"
                      aria-label="Share"
                    >
                      <FiShare2 size={22} className="sm:text-3xl" />
                    </button>
                    <button
                      onClick={toggleWishlist}
                      className="text-red-500 hover:scale-110 transition p-1 sm:p-2"
                      aria-label="Wishlist"
                    >
                      {isInWishlist ? (
                        <AiFillHeart size={24} className="sm:text-3xl" />
                      ) : (
                        <AiOutlineHeart size={24} className="sm:text-3xl" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Store Name */}
                <div className="flex items-center gap-1.5 sm:gap-2 mt-1">
                  {vendor?.avatar?.url ? (
                    <Image
                      src={vendor.avatar.url}
                      alt={vendor.name}
                      width={20}
                      height={20}
                      className="rounded-full"
                    />
                  ) : (
                    <MdOutlineVerified className="text-gray-500" size={16} />
                  )}
                  <Link
                    href={`/store/${typeof product.vendorId === 'object' ? product.vendorId._id : product.vendorId}`}
                    className="text-sm md:text-xs sm:text-sm text-blue-600 hover:underline flex items-center gap-1"
                  >
                    {vendor?.businessName || vendor?.name || "Store"}
                    <MdOutlineVerified className="text-green-500" size={12} />
                  </Link>
                </div>

                {/* Rating */}
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex items-center text-sm sm:text-base">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <span key={star}>
                        {avgRating >= star ? (
                          <AiFillStar className="text-yellow-400 text-sm sm:text-base" />
                        ) : avgRating >= star - 0.5 ? (
                          <FaStarHalfAlt className="text-yellow-400 text-sm sm:text-base" />
                        ) : (
                          <AiOutlineStar className="text-yellow-400 text-sm sm:text-base" />
                        )}
                      </span>
                    ))}
                  </div>
                  <span className="text-[10px] sm:text-sm text-gray-500">
                    ({totalReviews} reviews)
                  </span>
                  <span className="text-[10px] sm:text-sm text-green-600">
                    ⭐ {avgRating || "No ratings"}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline gap-2 flex-wrap">
                  <span className="text-2xl sm:text-3xl font-bold text-blue-600">
                    {formatNaira(currentPrice)}
                  </span>
                  {originalPrice > currentPrice && (
                    <span className="text-sm sm:text-lg text-gray-400 line-through">
                      {formatNaira(originalPrice)}
                    </span>
                  )}
                  {discountPercentage > 0 && (
                    <span className="bg-red-100 text-red-700 text-[10px] sm:text-sm px-2 md:px-1.5 sm:px-2 py-0.5 rounded-full">
                      -{discountPercentage}%
                    </span>
                  )}
                </div>

                {/* Variants Selection */}
                {product?.variants?.length > 0 && (
                  <div className="mt-4 flex flex-col gap-4">
                    {availableSizes.length > 0 && (
                      <div>
                        <h4 className="text-sm md:text-xs sm:text-sm font-semibold mb-2">Size</h4>
                        <div className="flex flex-wrap gap-2">
                          {availableSizes.map(size => (
                            <button
                              key={size}
                              onClick={() => setSelectedSize(size)}
                              className={`px-3 py-1 text-xs sm:text-sm border rounded-md transition ${selectedSize === size ? 'border-blue-600 bg-blue-50 text-blue-600 font-medium' : 'border-gray-300 hover:border-gray-400'}`}
                            >
                              {size}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {availableColors.length > 0 && (
                      <div>
                        <h4 className="text-sm md:text-xs sm:text-sm font-semibold mb-2">Color</h4>
                        <div className="flex flex-wrap gap-2">
                          {availableColors.map(color => {
                            const variantWithColor = product.variants.find(v => v.color === color);
                            const hex = variantWithColor?.colorHex || "#000000";
                            return (
                              <button
                                key={color}
                                onClick={() => setSelectedColor(color)}
                                className={`flex items-center gap-1.5 px-3 py-1 text-xs sm:text-sm border rounded-md transition ${selectedColor === color ? 'border-blue-600 bg-blue-50 font-medium' : 'border-gray-300 hover:border-gray-400'}`}
                              >
                                <span className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 rounded-full border border-gray-200 inline-block" style={{ backgroundColor: hex }}></span>
                                {color}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Stock & Shipping */}
                <div className="mt-2 sm:mt-4 flex flex-wrap items-center gap-2 sm:gap-4">
                  <span
                    className={`text-[10px] sm:text-sm font-medium ${
                      !isOutOfStock ? "text-green-600" : "text-red-600"
                    }`}
                  >
                    {!isOutOfStock
                      ? `✓ In Stock ${product.trackQuantity !== false ? `(${displayStock} left)` : ''}`
                      : "✗ Out of Stock"}
                  </span>
                 
                </div>

                {/* Description */}
                <div className="mt-3 sm:mt-4 border-t pt-2 sm:pt-4">
                  <h3 className="font-semibold text-gray-700 text-sm md:text-xs sm:text-sm mb-1">Description</h3>
                  <div className="relative">
                    <div
                      className={`text-gray-800 [&_*]:!text-gray-800 leading-relaxed prose prose-sm sm:prose-base max-w-none text-sm md:text-xs sm:text-sm transition-all duration-300 overflow-hidden ${isDescriptionExpanded ? 'max-h-[3000px]' : 'max-h-32 md:max-h-48'}`}
                      style={!isDescriptionExpanded ? { WebkitMaskImage: 'linear-gradient(to bottom, black 50%, transparent 100%)', maskImage: 'linear-gradient(to bottom, black 50%, transparent 100%)' } : {}}
                      dangerouslySetInnerHTML={{ __html: product.description }}
                    />
                    <button 
                      className={`text-emerald-600 font-semibold text-xs hover:underline focus:outline-none flex items-center gap-1 ${!isDescriptionExpanded ? 'absolute bottom-0 left-0 bg-white/80 pr-2 pt-4 w-full text-left' : 'mt-2'}`}
                      onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                    >
                      {isDescriptionExpanded ? "Show less" : "Read more"}
                    </button>
                  </div>
                </div>

                {/* Attributes */}
                <ProductSpecifications specifications={product.specifications} />

                {/* Quantity & Actions */}
                <div className="mt-4 sm:mt-6 flex flex-wrap gap-2 sm:gap-4 items-center">
                  <div className="flex border rounded-lg overflow-hidden">
                    <button
                      onClick={decrementCount}
                      className="px-3 sm:px-4 py-1.5 md:py-1.5 sm:py-2 bg-gray-100 hover:bg-gray-200 text-base sm:text-lg font-bold"
                    >
                      -
                    </button>
                    <span className="px-4 sm:px-6 py-1.5 md:py-1.5 sm:py-2 text-sm sm:text-lg font-medium">
                      {count}
                    </span>
                    <button
                      onClick={incrementCount}
                      className="px-3 sm:px-4 py-1.5 md:py-1.5 sm:py-2 bg-gray-100 hover:bg-gray-200 text-base sm:text-lg font-bold"
                    >
                      +
                    </button>
                  </div>
                  <button
                    onClick={addToCartHandler}
                    disabled={isOutOfStock}
                    className="flex items-center gap-1.5 sm:gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 sm:px-6 py-1.5 md:py-1.5 sm:py-2 rounded-lg font-medium transition disabled:bg-gray-400 text-sm md:text-xs sm:text-sm"
                  >
                    <AiOutlineShoppingCart size={16} className="sm:text-xl" /> Add to Cart
                  </button>
                </div>

                <div className="mt-2">
                  <button
                    onClick={() => setReportModalOpen(true)}
                    className="text-[10px] sm:text-xs text-gray-400 hover:text-red-500 flex items-center gap-1 transition-colors"
                    id="report-product-btn"
                  >
                    <MdOutlineFlag className="text-sm" /> Report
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

          {/* ── CUSTOMER REVIEWS – compact ── */}
          <div className="mt-6 sm:mt-12 bg-white rounded-2xl shadow-lg p-3 sm:p-6 lg:p-8">
            {/* Summary */}
            <div className="flex flex-col md:flex-row md:items-center gap-3 sm:gap-6">
              <div className="flex-1">
                <div className="flex items-center gap-2 sm:gap-4">
                  <span className="text-3xl sm:text-5xl font-bold text-blue-600">
                    {avgRating || "—"}
                  </span>
                  <div>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <span key={star}>
                          {avgRating >= star ? (
                            <FaStar className="text-yellow-400 text-base sm:text-xl" />
                          ) : avgRating >= star - 0.5 ? (
                            <FaStarHalfAlt className="text-yellow-400 text-base sm:text-xl" />
                          ) : (
                            <FaRegStar className="text-gray-300 text-base sm:text-xl" />
                          )}
                        </span>
                      ))}
                    </div>
                    <span className="text-sm md:text-xs sm:text-sm text-gray-500">
                      {totalReviews} review{totalReviews !== 1 && "s"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Rating Distribution Bars */}
              <div className="flex-1 space-y-0.5 sm:space-y-1">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = ratingDistribution[star] || 0;
                  const percentage = totalReviews ? (count / totalReviews) * 100 : 0;
                  return (
                    <div key={star} className="flex items-center gap-1 sm:gap-2 text-[10px] sm:text-sm">
                      <span className="w-6 sm:w-8 text-gray-600">{star}★</span>
                      <div className="flex-1 h-1.5 sm:h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500 rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="w-8 sm:w-10 text-gray-500 text-[8px] sm:text-xs">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Toggle & Sort + Write Review */}
            <div className="flex flex-wrap items-center justify-between mt-3 sm:mt-6 pt-3 sm:pt-4 border-t border-gray-100 gap-2">
              <button
                onClick={() => setShowReviews(!showReviews)}
                className="text-blue-600 hover:text-blue-800 font-medium text-sm md:text-xs sm:text-sm flex items-center gap-1"
              >
                {showReviews ? "Hide Reviews" : "Show Reviews"} ({totalReviews})
              </button>

              <div className="flex items-center gap-2">
                {showReviews && totalReviews > 0 && (
                  <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="text-[10px] sm:text-sm border border-gray-300 rounded-md px-2 sm:px-3 py-0.5 sm:py-1 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-base"
                  >
                    <option value="newest">Newest</option>
                    <option value="highest">Highest</option>
                    <option value="lowest">Lowest</option>
                  </select>
                )}
                <Link
                  href="/user/reviews"
                  className="bg-green-500 hover:bg-green-600 text-white text-[10px] sm:text-sm font-medium px-2.5 sm:px-4 py-0.5 sm:py-1.5 rounded-md transition"
                >
                  Write a Review
                </Link>
              </div>
            </div>

            {/* Review List with Pagination */}
            {showReviews && (
              <div className="mt-3 sm:mt-6">
                {visibleReviews.length > 0 ? (
                  <>
                    <div className="space-y-4 sm:space-y-6">
                      {visibleReviews.map((review, index) => (
                        <div
                          key={review._id || index}
                          className="border-b border-gray-100 pb-4 sm:pb-6 last:border-0"
                        >
                          <div className="flex items-start gap-3 sm:gap-4">
                            {/* Avatar */}
                            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold flex-shrink-0 relative">
                              {getInitials(review.user?.name || "U")}
                              {review.isVerifiedPurchase && (
                                <FaCheckCircle className="absolute -bottom-1 -right-1 text-green-500 bg-white rounded-full" size={12} />
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center justify-between gap-1">
                                <div>
                                  <p className="font-medium text-gray-800 text-sm md:text-xs sm:text-sm flex items-center gap-1.5">
                                    {review.user?.name || "Anonymous"}
                                    {review.isVerifiedPurchase && (
                                      <span className="text-green-600 text-[8px] sm:text-xs flex items-center gap-0.5 bg-green-50 px-2 md:px-1.5 sm:px-2 py-0.5 rounded-full">
                                        <FaCheckCircle size={8} /> Verified
                                      </span>
                                    )}
                                  </p>
                                  <div className="flex items-center gap-0.5 mt-0.5">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                      <span key={star}>
                                        {review.rating >= star ? (
                                          <FaStar className="text-yellow-400 text-[10px] sm:text-sm" />
                                        ) : (
                                          <FaRegStar className="text-gray-300 text-[10px] sm:text-sm" />
                                        )}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                                <span className="text-[8px] sm:text-xs text-gray-400">
                                  {formatDate(review.createdAt)}
                                </span>
                              </div>

                              {review.comment && (
                                <p className="text-gray-600 mt-0.5 text-[10px] sm:text-sm leading-relaxed">
                                  {review.comment}
                                </p>
                              )}

                              {review.images && review.images.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 sm:gap-2 mt-1.5">
                                  {review.images.map((img, idx) => (
                                    <div
                                      key={idx}
                                      onClick={() => setLightboxImage(img.url)}
                                      className="relative w-12 h-12 sm:w-16 sm:h-16 rounded-md overflow-hidden border border-gray-200 bg-gray-50 cursor-pointer hover:opacity-90 transition-opacity"
                                    >
                                      <Image
                                        src={img.url}
                                        alt={`Review image ${idx + 1}`}
                                        fill
                                        className="object-cover"
                                        sizes="48px"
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

                    {/* Load More Button */}
                    {hasMoreReviews && (
                      <div className="mt-4 sm:mt-6 text-center">
                        <button
                          onClick={loadMoreReviews}
                          className="text-blue-600 hover:text-blue-800 font-medium text-[10px] sm:text-sm border border-blue-200 hover:border-blue-400 rounded-md px-4 sm:px-6 py-1.5 md:py-1 sm:py-2 transition"
                        >
                          Load More Reviews ({visibleReviews.length} of {sortedReviews.length})
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-gray-500 text-center py-4 sm:py-6 text-sm md:text-xs sm:text-sm">
                    No reviews yet. Be the first!
                  </p>
                )}
              </div>
            )}
          </div>

          {/* ── Frequently Bought Together ── */}
          {frequentlyBought.length > 0 && (
            <div className="mt-6 sm:mt-12">
              <ScrollableRow title="Frequently Bought Together">
                {frequentlyBought.map((p) => (
                  <div key={p._id} className="w-48 sm:w-64 flex-shrink-0 flex">
                    <ProductCard product={p} />
                  </div>
                ))}
              </ScrollableRow>
            </div>
          )}

          {/* ── You May Also Like ── */}
          {similarProducts.length > 0 && (
            <div className="mt-6 sm:mt-12">
              <ScrollableRow title="You May Also Like">
                {similarProducts.map((p) => (
                  <div key={p._id} className="w-48 sm:w-64 flex-shrink-0 flex">
                    <ProductCard product={p} />
                  </div>
                ))}
              </ScrollableRow>
            </div>
          )}

          {/* ── More from this store ── */}
          {vendorProducts.length > 0 && (
            <div className="mt-6 sm:mt-12">
              <ScrollableRow title="More from this store">
                {vendorProducts.map((p) => (
                  <div key={p._id} className="w-48 sm:w-64 flex-shrink-0 flex">
                    <ProductCard product={p} isMoreFromSeller />
                  </div>
                ))}
              </ScrollableRow>
            </div>
          )}
        </main>

        {lightboxImage && (
          <div 
            className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-80 p-4"
            onClick={() => setLightboxImage(null)}
          >
            <div className="relative max-w-4xl max-h-[90vh] w-full h-full flex items-center justify-center">
              <button 
                onClick={() => setLightboxImage(null)}
                className="absolute top-2 right-2 sm:top-4 sm:right-4 z-50 text-white bg-black bg-opacity-50 hover:bg-opacity-80 rounded-full p-2 transition focus:outline-none"
                aria-label="Close lightbox"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <div className="relative w-full h-full" onClick={(e) => e.stopPropagation()}>
                <Image
                  src={lightboxImage}
                  alt="Expanded review"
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
      // It might be a deal instead of a product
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