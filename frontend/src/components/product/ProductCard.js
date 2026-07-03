// ProductCard.jsx – Fully compatible with both data models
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
 * Priority: isSponsored / promotedUntil > product.badge
 */
const resolveBadge = (product) => {
  const badgeMap = {
    official:    { label: "Official Store", color: "bg-blue-600 text-white" },
    sponsored:   { label: "Sponsored",   color: "bg-blue-600 text-white" },
    verified:    { label: "Verified",    color: "bg-indigo-600 text-white" },
    premium_vendor: { label: "Premium", color: "bg-purple-600 text-white" },
    best_seller: { label: "Best Seller", color: "bg-orange-500 text-white" },
    trending:    { label: "Trending",    color: "bg-violet-600 text-white" },
    top_rated:   { label: "Top Rated",   color: "bg-emerald-600 text-white" },
    new:         { label: "New",         color: "bg-sky-500 text-white" },
    new_arrival: { label: "New",         color: "bg-sky-500 text-white" },
    hot:         { label: "🔥 Hot",      color: "bg-red-500 text-white" },
    limited:     { label: "Limited",     color: "bg-amber-500 text-white" },
    flash_sale:  { label: "Flash Sale",  color: "bg-rose-600 text-white" },
  };

  // 1. If backend provides `badges` array, use the highest priority one we have a mapping for
  if (product.badges && Array.isArray(product.badges) && product.badges.length > 0) {
    for (const badgeKey of product.badges) {
      if (badgeMap[badgeKey]) return badgeMap[badgeKey];
    }
  }

  // 2. Fallback to legacy `badge` string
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
          <FaStar key={`f${i}`} className="text-yellow-400 text-[10px] sm:text-xs" />
        ))}
        {halfStar && (
          <FaStarHalfAlt className="text-yellow-400 text-[10px] sm:text-xs" />
        )}
        {[...Array(emptyStars)].map((_, i) => (
          <FaRegStar key={`e${i}`} className="text-gray-300 text-[10px] sm:text-xs" />
        ))}
      </div>
      {showCount && reviewCount !== undefined && (
        <span className="text-[10px] sm:text-xs text-gray-500 ml-0.5">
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
  // Selling price: try price, then discountPrice, fallback 0
  const currentPrice = parseFloat(product?.price ?? product?.discountPrice) || 0;
  // Original price: try compareAtPrice, then originalPrice, fallback 0
  const originalPrice = parseFloat(product?.compareAtPrice ?? product?.originalPrice) || 0;

  const rating        = product?.rating     || 0;
  const reviewCount   = product?.numReviews ?? product?.reviews?.length ?? 0;
  const stock         = product?.stock      || 0;
  const brandName     = product?.brand?.name || product?.brand || "";

  // Discount: use provided discountPercent, or compute if we have both prices
  const discountPercentage =
    product?.discountPercent ||
    (originalPrice > 0 && currentPrice < originalPrice
      ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
      : 0);

  const imageUrl   = product?.images?.[0]?.url;
  const productName = product?.name || "Unknown Product";
  const badge      = resolveBadge(product);
  const isInCart   = cartItems.some((item) => item._id === product._id);

  // ── Cart actions ────────────────────────────────────────────────────────

  const handleAddToCart = async () => {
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

  const incrementQty = () => {
    if (quantity < stock) setQuantity((q) => q + 1);
    else toast.error(`Only ${stock} available`);
  };
  const decrementQty = () => {
    if (quantity > 1) setQuantity((q) => q - 1);
  };

  const cardBase =
    "bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden group";

  // ── Layout: More from seller (compact horizontal) ─────────────────────

  if (isMoreFromSeller) {
    return (
      <Link href={`/product/${product._id}`} className="block group">
        <div className={`${cardBase} border border-gray-100 hover:border-gray-200`}>
          <div className="flex p-2 sm:p-3 gap-2 sm:gap-3">
            <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 bg-gray-50 rounded-lg overflow-hidden">
              <Image
                src={imageUrl || "/images/fallbackImage.jpg"}
                alt={productName}
                fill
                className="object-contain p-1"
                sizes="80px"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-start gap-1">
                <h4 className="text-xs sm:text-sm font-medium text-gray-800 truncate">
                  {productName.length > 25 ? productName.slice(0, 25) + "…" : productName}
                </h4>
                {discountPercentage > 0 && (
                  <span className="shrink-0 px-1 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">
                    -{discountPercentage}%
                  </span>
                )}
              </div>
              {brandName && (
                <p className="text-[10px] text-gray-500 mt-0.5 truncate">{brandName}</p>
              )}
              <RatingStars rating={rating} reviewCount={reviewCount} showCount={false} />
              <div className="mt-1 flex items-baseline gap-1 flex-wrap">
                <span className="text-xs sm:text-base font-bold text-gray-900">
                  {formatNaira(currentPrice)}
                </span>
                {originalPrice > currentPrice && (
                  <span className="text-[10px] text-gray-400 line-through">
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
      <Link href={`/deals/${product._id}`} className="block group">
        <div className={`${cardBase} border-2 border-red-200 hover:border-red-300`}>
          <div className="p-2 sm:p-3">
            <div className="relative w-full aspect-square bg-gray-50 rounded-lg overflow-hidden mb-2">
              <Image
                src={imageUrl || "/images/fallbackImage.jpg"}
                alt={productName}
                fill
                className="object-contain p-2"
                sizes="(max-width: 640px) 50vw, 250px"
              />
              {discountPercentage > 0 && (
                <div className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {discountPercentage}% OFF
                </div>
              )}
            </div>
            {brandName && (
              <p className="text-[10px] text-gray-500 mb-0.5 truncate">{brandName}</p>
            )}
            <h4 className="text-xs sm:text-sm font-medium text-gray-800 truncate mb-1">
              {productName.length > 18 ? productName.slice(0, 18) + "…" : productName}
            </h4>
            <RatingStars rating={rating} reviewCount={reviewCount} />
            <div className="flex items-baseline gap-1 flex-wrap mt-1">
              <span className="text-sm sm:text-lg font-bold text-red-600">
                {formatNaira(currentPrice)}
              </span>
              {originalPrice > currentPrice && (
                <span className="text-[10px] sm:text-sm text-gray-400 line-through">
                  {formatNaira(originalPrice)}
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>
    );
  }

  // ── Default card (full layout with badge support) ─────────────────────

  return (
    <div className={`${cardBase} border border-gray-200 hover:border-gray-300 flex flex-col h-full`}>
      {/* ── Image ── */}
      <Link href={`/product/${product._id}`} className="block overflow-hidden">
        <div className="relative w-full aspect-square bg-gradient-to-br from-gray-50 to-gray-100 overflow-hidden">
          <Image
            src={imageUrl || "/images/fallbackImage.jpg"}
            alt={productName}
            fill
            className="object-contain p-2 sm:p-3 transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 640px) 50vw, 250px"
          />

          {/* Discount badge – top left */}
          {discountPercentage > 0 && (
            <div className="absolute top-2 left-2 bg-gradient-to-r from-green-500 to-green-600 text-white text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow z-10">
              -{discountPercentage}%
            </div>
          )}

          {/* Rank / promo badge – top right */}
          {badge && (
            <div
              className={`absolute top-2 right-2 ${badge.color} text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow z-10 leading-tight`}
            >
              {badge.label}
            </div>
          )}

          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors duration-300" />
        </div>
      </Link>

      {/* ── Content ── */}
      <div className="p-2 sm:p-3 flex flex-col flex-grow">
        <Link href={`/product/${product._id}`} className="block">
          {/* Product name */}
          <h4 className="text-xs sm:text-sm font-semibold text-gray-800 line-clamp-2 min-h-[2rem] sm:min-h-[2.5rem] mb-0.5">
            {productName}
          </h4>

          {/* Brand – shown in all card types */}
          {brandName && (
            <p className="text-[10px] text-gray-400 truncate mb-0.5">{brandName}</p>
          )}

          {/* Rating */}
          <div className="mb-1 sm:mb-2">
            <RatingStars rating={rating} reviewCount={reviewCount} />
          </div>

          {/* Price row */}
          <div className="flex items-center flex-wrap gap-1 mb-1">
            <span className="text-sm sm:text-lg font-bold text-gray-900">
              {formatNaira(currentPrice)}
            </span>
            {originalPrice > currentPrice && (
              <span className="text-[10px] sm:text-sm text-gray-400 line-through">
                {formatNaira(originalPrice)}
              </span>
            )}
          </div>
        </Link>

        {/* Low stock warning – compact one‑line */}
        {stock > 0 && stock < 5 && (
          <div className="my-1.5">
            <div className="flex items-center justify-center gap-1 bg-orange-50 border border-orange-200 rounded-md py-1 px-2">
              <span className="text-orange-600 text-[10px] sm:text-xs font-medium">
                ⚠️ Only {stock} left — order soon
              </span>
            </div>
          </div>
        )}

        {/* Quantity picker + Add to Cart */}
        {stock > 0 ? (
          <div className="mt-auto pt-1 sm:pt-2 space-y-1">
            <div className="flex items-center justify-between gap-1">
              {/* Quantity stepper */}
              <div className="flex items-center border rounded-lg overflow-hidden shadow-sm">
                <button
                  onClick={decrementQty}
                  disabled={quantity <= 1}
                  className="px-1.5 sm:px-2 py-1 sm:py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-600 disabled:opacity-40 transition"
                  aria-label="Decrease quantity"
                >
                  <FaMinus size={8} />
                </button>
                <span className="w-6 sm:w-8 text-center text-xs sm:text-sm font-medium select-none">
                  {quantity}
                </span>
                <button
                  onClick={incrementQty}
                  disabled={quantity >= stock}
                  className="px-1.5 sm:px-2 py-1 sm:py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-600 disabled:opacity-40 transition"
                  aria-label="Increase quantity"
                >
                  <FaPlus size={8} />
                </button>
              </div>

              {/* Add to Cart button */}
              <button
                onClick={handleAddToCart}
                disabled={isAdding || isInCart}
                className="flex-1 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white py-1 sm:py-1.5 rounded-lg text-[10px] sm:text-sm font-medium flex items-center justify-center gap-1 transition disabled:bg-gray-400 shadow-sm"
              >
                <FaShoppingCart size={10} />
                {isInCart ? "In Cart" : isAdding ? "Adding…" : "Add"}
              </button>
            </div>
          </div>
        ) : (
          <button
            disabled
            className="mt-auto w-full bg-gray-100 text-gray-400 py-1 sm:py-1.5 rounded-lg text-[10px] sm:text-sm font-medium cursor-not-allowed"
          >
            Out of Stock
          </button>
        )}
      </div>
    </div>
  );
};

export default ProductCard;