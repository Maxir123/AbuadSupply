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
import { addItemToWishList, removeItemFromWishList } from "@/redux/slices/wishListSlice";
import VendorBadge from "../vendor/VendorBadge";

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
  const { wishListItems } = useSelector((state) => state.wishList);
  const [isAdding, setIsAdding] = useState(false);
  
  const isWishlisted = wishListItems?.some((item) => item._id === product._id);

  // Extract prices safely
  const currentPrice  = parseFloat(product?.price ?? product?.discountPrice) || 0;
  const originalPrice = parseFloat(product?.compareAtPrice ?? product?.originalPrice) || 0;
  const stock = product?.variants?.length > 0 
    ? product.variants.reduce((acc, v) => acc + (v.quantity || 0), 0)
    : (product?.stock || 0);

  // Discount math
  const discountPercentage =
    product?.discountPercent ||
    product?.discountPercentage ||
    product?.discount ||
    (originalPrice > 0 && currentPrice < originalPrice
      ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
      : 0);

  const hasDiscount = originalPrice > currentPrice && discountPercentage > 0;
  const imageUrl    = product?.images?.[0]?.url || "/images/fallbackImage.jpg";
  const productName = product?.name || "Unknown Product";
  const badge       = resolveBadge(product);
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

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      if (isWishlisted) {
        await dispatch(removeItemFromWishList(product._id)).unwrap();
      } else {
        await dispatch(addItemToWishList(product)).unwrap();
      }
    } catch (err) {
      toast.error(err || "Failed to update wishlist");
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="relative flex flex-col h-full group select-none">


      <div className="flex flex-col h-full w-full bg-white rounded-lg sm:rounded-xl border border-gray-100/80 transition-all duration-300 hover:border-gray-200 hover:shadow-lg hover:shadow-gray-100/50 p-1.5 sm:p-2.5 relative z-0">

        {/* ── Image Stage ── */}
        <div className="relative w-full aspect-square bg-gray-50/60 rounded-md sm:rounded-lg overflow-hidden mb-1.5 sm:mb-2.5 flex items-center justify-center transition-colors group-hover:bg-gray-50">
          <Link
            href={product.saleStart || product.saleEnd ? `/deals/${product._id}` : `/deals/${product._id}`}
            className="absolute inset-0 z-10"
            title={productName}
          >
            <span className="sr-only">View {productName}</span>
          </Link>

          <Image
            src={imageUrl}
            alt={productName}
            fill
            className="object-contain p-2 sm:p-3 transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 50vw, 240px"
          />

          {/* Discount Badge (circular, gradient) — sole source of discount % */}
          {discountPercentage > 0 ? (
            <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 bg-gradient-to-br from-rose-50 to-rose-100 border-2 border-red-500 text-red-600 text-[10px] sm:text-xs font-extrabold w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shadow-sm z-10 leading-none tracking-tighter">
              -{discountPercentage}%
            </div>
          ) : badge ? (
            /* General status badge (if no discount) */
            <div className={`absolute top-1.5 right-1.5 sm:top-2 sm:right-2 border text-[8px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full shadow-sm z-10 ${badge.color}`}>
              {badge.label}
            </div>
          ) : null}

          {/* Wishlist Heart (top-left) */}
          <button
            onClick={handleWishlist}
            className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-white/80 backdrop-blur-sm shadow-sm border border-gray-200 flex items-center justify-center z-20 hover:scale-110 transition-all duration-200 focus:outline-none group/heart"
            aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          >
            {isWishlisted ? (
              <FaHeart className="text-[#f68b1e] text-[10px] sm:text-sm animate-bounce" />
            ) : (
              <FaRegHeart className="text-gray-400 text-[10px] sm:text-sm group-hover/heart:text-[#f68b1e] transition-colors" />
            )}
          </button>

          {/* Vendor Badge – bottom-left of the image */}
          <div className="absolute left-1.5 bottom-1.5 sm:left-2 sm:bottom-2 z-20 max-w-[calc(100%-1.5rem)] pointer-events-auto">
            <VendorBadge 
              vendor={product?.vendorId} 
            />
          </div>

          {/* Quick Add Button (appears on hover at bottom) */}
          <div className="absolute bottom-1.5 left-1.5 right-1.5 sm:bottom-2 sm:left-2 sm:right-2 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none group-hover:pointer-events-auto">
            {stock > 0 ? (
              <button
                onClick={handleAddToCart}
                disabled={isAdding || isInCart}
                className={`w-full py-1 sm:py-1.5 text-[10px] sm:text-xs font-semibold rounded-lg shadow-sm transition-all flex items-center justify-center gap-1 sm:gap-1.5 ${
                  isInCart
                    ? "bg-emerald-600 text-white cursor-default"
                    : "bg-white/90 backdrop-blur-sm text-gray-800 border border-gray-200 hover:bg-[#f68b1e] hover:text-white hover:border-[#f68b1e] active:scale-[0.97]"
                }`}
              >
                <FaShoppingCart size={11} />
                {isInCart ? "In Cart" : isAdding ? "Adding…" : "Quick Add"}
              </button>
            ) : (
              <div className="w-full py-1 sm:py-1.5 text-[10px] sm:text-xs font-medium text-gray-400 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-lg text-center">
                Out of Stock
              </div>
            )}
          </div>

          {/* Out of stock overlay (always visible if stock = 0) */}
          {stock <= 0 && (
            <div className="absolute inset-0 bg-black/5 backdrop-blur-[1px] flex items-center justify-center z-20">
              <span className="bg-black/70 text-white text-[9px] sm:text-[10px] font-bold px-2 sm:px-3 py-1 rounded-full shadow-lg">
                Out of Stock
              </span>
            </div>
          )}
        </div>

        {/* ── Content Block ── */}
        <div className="flex flex-col px-0.5 flex-1 relative z-20">
          {/* Title: one line on mobile and desktop */}
          <Link href={product.saleStart || product.saleEnd ? `/deals/${product._id}` : `/deals/${product._id}`}>
            <h4 className="text-[11px] sm:text-sm font-medium text-gray-800 truncate leading-tight sm:leading-snug mb-1 group-hover:text-blue-600 transition-colors">
              {productName}
            </h4>
          </Link>

          {/* Price block, pinned to the bottom of the content area */}
          <div className="mt-auto flex items-baseline gap-1.5 flex-wrap">
            <span className="text-xs sm:text-base font-extrabold text-gray-900 leading-none">
              {formatNaira(currentPrice)}
            </span>
            {hasDiscount && (
              <span className="text-[9px] sm:text-xs text-gray-400 line-through leading-none">
                {formatNaira(originalPrice)}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MinimalProductCard;