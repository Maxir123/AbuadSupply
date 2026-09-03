import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Link from "next/link";
import Image from "next/image";
import { toast } from "react-toastify";
import {
  FaShoppingCart,
  FaPlus,
  FaMinus,
  FaStar,
  FaStarHalfAlt,
  FaRegStar,
} from "react-icons/fa";
import { addItemToCart } from "@/redux/slices/cartSlice";
import VendorBadge from "../vendor/VendorBadge";

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Format amount in Nigerian Naira (whole numbers, no decimals) */
const formatNaira = (amount) => {
  const num = parseFloat(amount) || 0;
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(num);
};

/**
 * Determine which badge (if any) to show on the product image.
 * Priority: activeBoost > badges > product.badge
 */
const resolveBadge = (product) => {
  // Check for active product boost first (highest priority)
  if (product.activeBoost && product.activeBoost.status === 'active' && new Date(product.activeBoost.expiresAt) > new Date()) {
    return { 
      label: product.activeBoost.label || "Sponsored", 
      color: "bg-orange-500 text-white" 
    };
  }

  const badgeMap = {
    official:       { label: "Official Store", color: "bg-blue-600 text-white" },
    sponsored:      { label: "Sponsored",      color: "bg-blue-600 text-white" },
    verified:       { label: "Verified",       color: "bg-indigo-600 text-white" },
    premium_vendor: { label: "Premium",        color: "bg-purple-600 text-white" },
    best_seller:    { label: "Best Seller",    color: "bg-orange-500 text-white" },
    trending:       { label: "Trending",       color: "bg-violet-600 text-white" },
    top_rated:      { label: "Top Rated",      color: "bg-emerald-600 text-white" },
    new:            { label: "New",            color: "bg-sky-500 text-white" },
    new_arrival:    { label: "New",            color: "bg-sky-500 text-white" },
    hot:            { label: "🔥 Hot",         color: "bg-red-500 text-white" },
    limited:        { label: "Limited",        color: "bg-amber-500 text-white" },
    flash_sale:     { label: "Flash Sale",     color: "bg-rose-600 text-white" },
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

// ── Star Rating Component ──────────────────────────────────────────────────

const RatingStars = ({ rating, reviewCount, showCount = true }) => {
  const fullStars  = Math.floor(rating || 0);
  const halfStar   = (rating % 1) >= 0.5;
  const emptyStars = 5 - fullStars - (halfStar ? 1 : 0);

  return (
    <div className="flex items-center gap-0.5 sm:gap-1">
      <div className="flex items-center gap-0.5">
        {[...Array(fullStars)].map((_, i) => (
          <FaStar key={`f${i}`} className="text-yellow-400 text-[9px] sm:text-xs" />
        ))}
        {halfStar && (
          <FaStarHalfAlt className="text-yellow-400 text-[9px] sm:text-xs" />
        )}
        {[...Array(emptyStars)].map((_, i) => (
          <FaRegStar key={`e${i}`} className="text-gray-300 text-[9px] sm:text-xs" />
        ))}
      </div>
      {showCount && reviewCount !== undefined && (
        <span className="text-[9px] sm:text-xs text-gray-400 ml-0.5">
          ({reviewCount})
        </span>
      )}
    </div>
  );
};

// ── Main Component ─────────────────────────────────────────────────────────

const ProductCard = ({
  product,
  isSale = false,
  isMoreFromSeller = false,
}) => {
  const dispatch = useDispatch();
  const { cartItems } = useSelector((state) => state.cart);
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);

  // ── Data extraction – supports both naming conventions ────────────────
  const currentPrice = parseFloat(product?.price ?? product?.discountPrice) || 0;
  const originalPrice = parseFloat(product?.compareAtPrice ?? product?.originalPrice) || 0;

  const rating      = product?.rating     || 0;
  const reviewCount = product?.numReviews ?? product?.reviews?.length ?? 0;
  const stock       = product?.variants?.length > 0 
    ? product.variants.reduce((acc, v) => acc + (v.quantity || 0), 0)
    : (product?.stock || 0);
  const brandName   = product?.brand?.name || product?.brand || "";

  const discountPercentage =
    product?.discountPercent ||
    (originalPrice > 0 && currentPrice < originalPrice
      ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
      : 0);

  const imageUrl    = product?.images?.[0]?.url;
  const productName = product?.name || "Unknown Product";
  const badge       = resolveBadge(product);
  const isInCart    = cartItems.some((item) => item._id === product._id);

  // ── Cart actions ────────────────────────────────────────────────────────

  const handleAddToCart = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (isInCart) {
      toast.info("Item already in cart");
      return;
    }
    if (stock < quantity) {
      toast.error(`Only ${stock} item(s) in stock`);
      return;
    }
    setIsAdding(true);
    try {
      await dispatch(addItemToCart({ ...product, qty: quantity }));
      toast.success(`Added ${quantity} item(s) to cart`);
      setQuantity(1);
    } catch {
      toast.error("Failed to add item");
    } finally {
      setIsAdding(false);
    }
  };

  const incrementQty = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (quantity < stock) setQuantity((q) => q + 1);
    else toast.error(`Only ${stock} available`);
  };

  const decrementQty = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (quantity > 1) setQuantity((q) => q - 1);
  };

  const cardBase =
    "bg-white rounded-xl shadow-xs hover:shadow-lg transition-all duration-300 overflow-hidden group border border-gray-100 sm:border-gray-200";

  // ── Layout: More from seller (compact horizontal) ─────────────────────
  // NOTE: image here is only 56-64px, too small for a legible badge overlay —
  // vendor badge stays inline next to the brand name for this layout.

  if (isMoreFromSeller) {
    return (
      <Link href={`${product?.isSale ? '/deals/' : '/product/'}${product._id}`} className="block group h-full" title={productName}>
        <div className={`${cardBase} h-full`}>
          {/* Increased horizontal padding px-2.5 sm:px-3 for right breathing room */}
          <div className="flex px-2.5 sm:px-3 py-1.5 sm:py-2.5 gap-2 sm:gap-3 items-center h-full">
            <div className="relative w-14 h-14 sm:w-16 sm:h-16 flex-shrink-0 bg-gray-50 rounded-lg overflow-hidden border border-gray-100">
              <Image
                src={imageUrl || "/images/fallbackImage.jpg"}
                alt={productName}
                fill
                className="object-cover"
                sizes="64px"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-start gap-1.5">
                <h4 className="text-[11px] sm:text-xs font-medium text-gray-800 truncate leading-tight">
                  {productName}
                </h4>
                {discountPercentage > 0 && (
                  <span className="shrink-0 px-1.5 py-0.5 rounded text-[9px] font-bold bg-red-100 text-red-700 leading-none">
                    -{discountPercentage}%
                  </span>
                )}
              </div>
              
              {(brandName || product?.vendorId) && (
                <div className="flex items-center gap-1.5 mt-0.5">
                  {brandName && (
                    <p className="text-[9px] sm:text-[10px] text-gray-400 truncate leading-none" title={brandName}>
                      {brandName}
                    </p>
                  )}
                  <VendorBadge vendor={product?.vendorId} />
                </div>
              )}

              <div className="my-0.5">
                <RatingStars rating={rating} reviewCount={reviewCount} showCount={false} />
              </div>
              <div className="flex items-baseline gap-1 flex-wrap">
                <span className="text-xs sm:text-sm font-bold text-gray-900 leading-none">
                  {formatNaira(currentPrice)}
                </span>
                {originalPrice > currentPrice && (
                  <span className="text-[9px] sm:text-xs text-gray-400 line-through">
                    {formatNaira(originalPrice)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </Link>
    );
  }

  // ── Layout: Flash Sale card ────────────────────────────────────────────

  if (isSale) {
    return (
      <Link href={`/deals/${product._id}`} className="block group" title={productName}>
        <div className={`${cardBase} border-red-200 hover:border-red-300`}>
          {/* Increased horizontal padding px-2.5 sm:px-3 */}
          <div className="px-2.5 sm:px-3 py-1.5 sm:py-2.5">
            <div className="relative w-full aspect-square bg-gray-50 rounded-lg overflow-hidden mb-1.5">
              <Image
                src={imageUrl || "/images/fallbackImage.jpg"}
                alt={productName}
                fill
                className="object-cover"
                sizes="(max-width: 640px) 50vw, 220px"
              />
              {discountPercentage > 0 && (
                <div className="absolute top-1.5 left-1.5 bg-red-600 text-white text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded shadow-2xs z-10">
                  {discountPercentage}% OFF
                </div>
              )}
              {badge && (
                <div className={`absolute top-1.5 right-1.5 ${badge.color} text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded shadow-2xs z-10 leading-none`}>
                  {badge.label}
                </div>
              )}
              {/* Vendor Badge — bottom-left of the image */}
              <VendorBadge 
                vendor={product?.vendorId} 
                className="absolute left-1.5 bottom-1.5 z-10 max-w-[calc(100%-0.75rem)]" 
              />
            </div>
            {brandName && (
              <p className="text-[9px] sm:text-[10px] text-gray-400 truncate leading-none mb-0.5" title={brandName}>
                {brandName}
              </p>
            )}
            <h4 className="text-[11px] sm:text-xs font-medium text-gray-800 truncate leading-tight mb-1">
              {productName}
            </h4>
            <RatingStars rating={rating} reviewCount={reviewCount} />
            <div className="flex items-baseline gap-1 flex-wrap mt-1">
              <span className="text-xs sm:text-base font-bold text-red-600 leading-none">
                {formatNaira(currentPrice)}
              </span>
              {originalPrice > currentPrice && (
                <span className="text-[9px] sm:text-xs text-gray-400 line-through">
                  {formatNaira(originalPrice)}
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>
    );
  }

  // ── Default card (full layout with sleek responsive spacing) ──────────

  return (
    <div className={`${cardBase} flex flex-col h-full`}>
      {/* ── Image ── */}
      <Link href={`${product?.isSale ? '/deals/' : '/product/'}${product._id}`} className="block overflow-hidden relative">
        <div className="relative w-full aspect-square bg-gray-50/80 overflow-hidden border-b border-gray-100/60">
          <Image
            src={imageUrl || "/images/fallbackImage.jpg"}
            alt={productName}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 640px) 50vw, 220px"
          />

          {/* Discount badge – top left */}
          {discountPercentage > 0 && (
            <div className="absolute top-1.5 left-1.5 bg-emerald-600 text-white text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded shadow-2xs z-10">
              -{discountPercentage}%
            </div>
          )}

          {/* Rank / promo badge – top right */}
          {badge && (
            <div className={`absolute top-1.5 right-1.5 ${badge.color} text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded shadow-2xs z-10 leading-none`}>
              {badge.label}
            </div>
          )}

          {/* Vendor Badge – bottom left */}
          <VendorBadge 
            vendor={product?.vendorId} 
            className="absolute left-1.5 bottom-1.5 sm:left-2 sm:bottom-2 z-10 max-w-[calc(100%-0.75rem)] sm:max-w-[calc(100%-1rem)]" 
          />
        </div>
      </Link>

      {/* ── Content (Wider px-2.5 sm:px-3 for right breathing room, tight py-1.5 sm:py-2) ── */}
      <div className="px-2.5 sm:px-3 py-1.5 sm:py-2 flex flex-col flex-grow justify-between gap-1.5">
        <div>
          {/* Added title={productName} for hover tooltips on super long titles! */}
          <Link 
            href={`${product?.isSale ? '/deals/' : '/product/'}${product._id}`} 
            className="block group-hover:text-blue-600 transition-colors"
            title={productName}
          >
            {brandName && (
              <p className="text-[9px] sm:text-[10px] text-gray-400 truncate leading-none mb-0.5 mt-0.5" title={brandName}>
                {brandName}
              </p>
            )}

            {/* Truncated so long SEO names stay on 1 line without breaking layout */}
            <h4 className="text-[11px] sm:text-xs font-semibold text-gray-800 truncate leading-snug mb-0.5">
              {productName}
            </h4>

            {/* Rating */}
            <div className="mb-1 sm:mb-1.5">
              <RatingStars rating={rating} reviewCount={reviewCount} />
            </div>

            {/* Price row */}
            <div className="flex items-baseline flex-wrap gap-1 mb-0.5">
              <span className="text-xs sm:text-base font-bold text-gray-900 leading-none">
                {formatNaira(currentPrice)}
              </span>
              {originalPrice > currentPrice && (
                <span className="text-[9px] sm:text-xs text-gray-400 line-through">
                  {formatNaira(originalPrice)}
                </span>
              )}
              {discountPercentage > 0 && (
                <span className="shrink-0 px-1.5 py-0.5 rounded text-[9px] font-bold bg-red-100 text-red-700 leading-none ml-1">
                  -{discountPercentage}%
                </span>
              )}
            </div>
          </Link>

          {/* Variant swatches preview */}
          {product?.variants?.length > 0 && (
            <div className="flex items-center gap-1 my-0.5">
              {product.variants.slice(0, 4).map((v, i) => (
                <div 
                  key={i} 
                  className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border border-gray-200/60 shadow-sm" 
                  style={{ backgroundColor: v.colorHex || '#ccc' }} 
                  title={v.color || v.size} 
                />
              ))}
              {product.variants.length > 4 && (
                <span className="text-[8px] sm:text-[9px] text-gray-500 font-medium">
                  +{product.variants.length - 4}
                </span>
              )}
            </div>
          )}

          {/* Low stock warning – Sleek inline pill */}
          {stock > 0 && stock < 5 && (
            <div className="my-0.5">
              <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200/60 text-amber-700 text-[9px] sm:text-[10px] font-medium py-0.5 px-1.5 rounded leading-none">
                ⚠️ Only {stock} left
              </span>
            </div>
          )}

          {/* Campus availability tag — separate from promo badges */}
          {product?.campusAvailability && (
            <div className="my-0.5">
              {product.campusAvailability === "on_campus" ? (
                <span className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200/60 text-emerald-700 text-[9px] sm:text-[10px] font-medium py-0.5 px-1.5 rounded leading-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  On Campus
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 bg-sky-50 border border-sky-200/60 text-sky-700 text-[9px] sm:text-[10px] font-medium py-0.5 px-1.5 rounded leading-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
                  Off Campus
                </span>
              )}
            </div>
          )}
        </div>

        {/* ── Sleek Responsive Action Row ── */}
        <div className="pt-0.5 mt-auto">
          {stock > 0 ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              
              {product?.hasVariants || product?.variants?.length > 0 ? (
                <Link
                  href={`${product?.isSale ? '/deals/' : '/product/'}${product._id}`}
                  className="flex-1 h-6 sm:h-7.5 px-1.5 sm:px-2.5 rounded-md text-[10px] sm:text-xs font-semibold flex items-center justify-center gap-1 transition-all shadow-2xs hover:shadow-md active:scale-[0.98] bg-gray-900 hover:bg-black text-white"
                >
                  <span className="truncate">Select Options</span>
                </Link>
              ) : (
                <>
                  {/* Stepper: Tighter h-6 on mobile, h-7.5 on desktop */}
                  <div className="flex items-center justify-between bg-gray-100 rounded-md p-0.5 border border-gray-200/60 shrink-0 h-6 sm:h-7.5">
                    <button
                      type="button"
                      onClick={decrementQty}
                      disabled={quantity <= 1}
                      className="w-5 sm:w-6 h-full flex items-center justify-center rounded bg-white text-gray-600 shadow-2xs hover:text-blue-600 active:scale-95 disabled:opacity-30 disabled:hover:text-gray-600 disabled:shadow-none disabled:bg-transparent transition-all"
                      aria-label="Decrease quantity"
                    >
                      <FaMinus className="text-[8px] sm:text-[9px]" />
                    </button>
                    
                    <span className="w-4 sm:w-6 text-center text-[10px] sm:text-xs font-semibold text-gray-800 select-none">
                      {quantity}
                    </span>
                    
                    <button
                      type="button"
                      onClick={incrementQty}
                      disabled={quantity >= stock}
                      className="w-5 sm:w-6 h-full flex items-center justify-center rounded bg-white text-gray-600 shadow-2xs hover:text-blue-600 active:scale-95 disabled:opacity-30 disabled:hover:text-gray-600 disabled:shadow-none disabled:bg-transparent transition-all"
                      aria-label="Increase quantity"
                    >
                      <FaPlus className="text-[8px] sm:text-[9px]" />
                    </button>
                  </div>

                  {/* Add to Cart button: Tighter h-6 on mobile, h-7.5 on desktop */}
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={isAdding || isInCart}
                    className={`flex-1 h-6 sm:h-7.5 px-1.5 sm:px-2.5 rounded-md text-[10px] sm:text-xs font-semibold flex items-center justify-center gap-1 transition-all shadow-2xs hover:shadow-md active:scale-[0.98] ${
                      isInCart
                        ? "bg-emerald-600 text-white cursor-default shadow-none hover:shadow-none"
                        : "bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none"
                    }`}
                  >
                    <FaShoppingCart className="text-[9px] sm:text-[11px] shrink-0" />
                    <span className="truncate">
                      {isInCart ? "In Cart" : isAdding ? "Adding…" : "Add"}
                    </span>
                  </button>
                </>
              )}
              
            </div>
          ) : (
            <button
              disabled
              className="w-full h-6 sm:h-7.5 bg-gray-100 text-gray-400 rounded-md text-[10px] sm:text-xs font-medium cursor-not-allowed border border-gray-200"
            >
              Out of Stock
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;