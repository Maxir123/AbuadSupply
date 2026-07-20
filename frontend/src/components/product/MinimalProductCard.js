// components/product/MinimalProductCard.jsx
import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Link from "next/link";
import Image from "next/image";
import { toast } from "react-toastify";
import {
  FaShoppingCart,
  FaHeart,
  FaRegHeart,
} from "react-icons/fa";
import { addItemToCart } from "@/redux/slices/cartSlice";

/** Format amount in Nigerian Naira (whole numbers, no decimals) */
const formatNaira = (amount) => {
  const num = parseFloat(amount) || 0;
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(num);
};

const resolveBadge = (product) => {
  const badgeMap = {
    official:       { label: "Official",    color: "border-blue-600 text-blue-600 bg-blue-50" },
    sponsored:      { label: "Sponsored",   color: "border-indigo-600 text-indigo-600 bg-indigo-50" },
    verified:       { label: "Verified",    color: "border-blue-600 text-blue-600 bg-blue-50" },
    premium_vendor: { label: "Premium",     color: "border-purple-600 text-purple-600 bg-purple-50" },
    best_seller:    { label: "Best Seller", color: "border-orange-500 text-orange-600 bg-orange-50" },
    trending:       { label: "Trending",    color: "border-violet-600 text-violet-600 bg-violet-50" },
    top_rated:      { label: "Top Rated",   color: "border-emerald-600 text-emerald-600 bg-emerald-50" },
    new:            { label: "New",         color: "border-sky-500 text-sky-600 bg-sky-50" },
    new_arrival:    { label: "New",         color: "border-sky-500 text-sky-600 bg-sky-50" },
    hot:            { label: "🔥 Hot",      color: "border-red-500 text-red-600 bg-red-50" },
    limited:        { label: "Limited",     color: "border-amber-500 text-amber-600 bg-amber-50" },
  };

  if (product.badges && Array.isArray(product.badges) && product.badges.length > 0) {
    for (const badgeKey of product.badges) {
      if (badgeMap[badgeKey]) return badgeMap[badgeKey];
    }
  }

  if (product.badge && badgeMap[product.badge]) {
    return badgeMap[product.badge];
  }

  return null;
};

const MinimalProductCard = ({ product }) => {
  const dispatch = useDispatch();
  const { cartItems } = useSelector((state) => state.cart);
  const [isAdding, setIsAdding] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);

  // Extract prices safely
  const currentPrice  = parseFloat(product?.price ?? product?.discountPrice) || 0;
  const originalPrice = parseFloat(product?.compareAtPrice ?? product?.originalPrice) || 0;
  const stock         = product?.stock || 0;

  // Discount math
  const discountPercentage =
    product?.discountPercent ||
    product?.discountPercentage ||
    product?.discount ||
    (originalPrice > 0 && currentPrice < originalPrice
      ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
      : 0);

  const imageUrl    = product?.images?.[0]?.url || "/images/fallbackImage.jpg";
  const productName = product?.name || "Unknown Product";
  const badge       = resolveBadge(product);
  const vendorBadge = product?.vendorId?.vendorBadge || "";
  const isInCart    = cartItems.some((item) => item._id === product._id);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isInCart) {
      toast.info("Already in cart");
      return;
    }
    if (stock <= 0) {
      toast.error("Out of stock");
      return;
    }
    setIsAdding(true);
    try {
      await dispatch(addItemToCart({ ...product, qty: 1 }));
      toast.success("Added to cart");
    } catch {
      toast.error("Failed to add");
    } finally {
      setIsAdding(false);
    }
  };

  const handleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsWishlisted(!isWishlisted);
    toast.success(!isWishlisted ? "Added to wishlist" : "Removed from wishlist");
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <Link 
      href={product.saleStart || product.saleEnd ? `/deals/${product._id}` : `/product/${product._id}`} 
      className="block group select-none"
      title={productName}
    >
      <div className="flex flex-col h-full bg-white rounded-xl border border-gray-100/80 transition-all duration-300 hover:border-gray-200 hover:shadow-lg hover:shadow-gray-100/50 p-2.5">
        
        {/* ── Image Stage ── */}
        <div className="relative w-full aspect-square bg-gray-50/60 rounded-lg overflow-hidden mb-2.5 flex items-center justify-center transition-colors group-hover:bg-gray-50">
          <Image
            src={imageUrl}
            alt={productName}
            fill
            className="object-contain p-3 transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 50vw, 240px"
          />

          {/* Discount Badge (circular, gradient) */}
          {discountPercentage > 0 ? (
            <div className="absolute top-2 right-2 bg-gradient-to-br from-rose-50 to-rose-100 border-2 border-red-500 text-red-600 text-[11px] sm:text-xs font-extrabold w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shadow-sm z-10 leading-none tracking-tighter">
              -{discountPercentage}%
            </div>
          ) : badge ? (
            /* General status badge (if no discount) */
            <div className={`absolute top-2 right-2 border text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm z-10 ${badge.color}`}>
              {badge.label}
            </div>
          ) : null}

          {/* Wishlist Heart (top-left) */}
          <button
            onClick={handleWishlist}
            className="absolute top-2 left-2 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/80 backdrop-blur-sm shadow-sm border border-gray-200 flex items-center justify-center z-10 hover:scale-110 transition-all duration-200 focus:outline-none group/heart"
            aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          >
            {isWishlisted ? (
              <FaHeart className="text-[#f68b1e] text-xs sm:text-sm animate-bounce" />
            ) : (
              <FaRegHeart className="text-gray-400 text-xs sm:text-sm group-hover/heart:text-[#f68b1e] transition-colors" />
            )}
          </button>

          {/* Quick Add Button (appears on hover at bottom) */}
          <div className="absolute bottom-2 left-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none group-hover:pointer-events-auto">
            {stock > 0 ? (
              <button
                onClick={handleAddToCart}
                disabled={isAdding || isInCart}
                className={`w-full py-1.5 text-xs font-semibold rounded-lg shadow-sm transition-all flex items-center justify-center gap-1.5 ${
                  isInCart
                    ? "bg-emerald-600 text-white cursor-default"
                    : "bg-white/90 backdrop-blur-sm text-gray-800 border border-gray-200 hover:bg-[#f68b1e] hover:text-white hover:border-[#f68b1e] active:scale-[0.97]"
                }`}
              >
                <FaShoppingCart size={12} />
                {isInCart ? "In Cart" : isAdding ? "Adding…" : "Quick Add"}
              </button>
            ) : (
              <div className="w-full py-1.5 text-xs font-medium text-gray-400 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-lg text-center">
                Out of Stock
              </div>
            )}
          </div>

          {/* Out of stock overlay (always visible if stock = 0) */}
          {stock <= 0 && (
            <div className="absolute inset-0 bg-black/5 backdrop-blur-[1px] flex items-center justify-center z-20">
              <span className="bg-black/70 text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-lg">
                Out of Stock
              </span>
            </div>
          )}
        </div>

        {/* ── Content Block ── */}
        <div className="flex flex-col px-0.5">
          {/* Vendor Badge (Minimal) */}
          {vendorBadge && (
            <div className="mb-1">
              <span className="inline-block px-1.5 py-[2px] rounded-full text-[8px] sm:text-[9px] font-semibold bg-blue-50 text-blue-600 border border-blue-100 leading-none truncate max-w-[100px]" title={vendorBadge}>
                {vendorBadge}
              </span>
            </div>
          )}

          {/* Title: limited to two lines */}
          <h4 className="text-xs sm:text-sm font-medium text-gray-800 line-clamp-2 leading-snug mb-1 group-hover:text-blue-600 transition-colors">
            {productName}
          </h4>

          {/* Price row: current price + optional save tag */}
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-sm sm:text-base font-extrabold text-gray-900 leading-none">
              {formatNaira(currentPrice)}
            </span>
            {originalPrice > currentPrice && discountPercentage > 0 && (
              <span className="text-[10px] font-semibold text-green-700 bg-green-50 px-1.5 py-0.5 rounded-full border border-green-200">
                Save {discountPercentage}%
              </span>
            )}
          </div>

          {/* Strikethrough old price (if exists) */}
          {originalPrice > currentPrice ? (
            <span className="text-[11px] sm:text-xs text-gray-400 line-through mt-0.5">
              {formatNaira(originalPrice)}
            </span>
          ) : (
            <span className="h-4 mt-0.5" /> /* spacer to keep layout consistent */
          )}
        </div>
      </div>
    </Link>
  );
};

export default MinimalProductCard;