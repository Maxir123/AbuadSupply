// pages/sale/[id].js
import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { AiFillHeart, AiOutlineHeart } from "react-icons/ai";
import { FiShare2 } from "react-icons/fi";
import { FaStar, FaFire, FaBolt, FaShoppingCart, FaTag } from "react-icons/fa";
import Image from "next/image";
import Head from "next/head";
import axios from "axios";
import { Button, TextField, Modal, Box } from "@mui/material";
import { addItemToCart } from "@/redux/slices/cartSlice";
import { addItemToWishList, removeItemFromWishList } from "@/redux/slices/wishListSlice";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ProductCard from "@/components/product/ProductCard";
import CountdownTimer from "@/components/routes/sales/CountdownTimer";
import { createProductReview } from "@/redux/slices/productSlice";
import { sanitizeHtml } from "@/utils/sanitizeHtml";
import { formatNaira, koboToNaira } from "@/utils/format";

import { FaMicrochip, FaMemory, FaHdd, FaDesktop, FaBatteryFull, FaCamera, FaRuler, FaWeight, FaPalette } from "react-icons/fa";
import { FaCogs } from "react-icons/fa";

// ── Attribute Icons ──
const attributeIcons = {
  processor: FaMicrochip,
  memory: FaMemory,
  storage: FaHdd,
  display: FaDesktop,
  battery: FaBatteryFull,
  camera: FaCamera,
  dimensions: FaRuler,
  weight: FaWeight,
  color: FaPalette,
  material: FaTag,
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

const SaleProductDetails = ({ sale, relatedSales }) => {
  const router = useRouter();
  const { id } = router.query;
  const dispatch = useDispatch();
  const { error } = useSelector((state) => state.products);
  const { cartItems } = useSelector((state) => state.cart);
  const { wishListItems } = useSelector((state) => state.wishList);
  const { userInfo } = useSelector((state) => state.user);

  const [count, setCount] = useState(1);
  const [isInWishlist, setIsInWishlist] = useState(false);
  const [selectedImage, setSelectedImage] = useState(
    sale?.images?.length > 0 ? sale.images[0].url : "/default-image.jpg"
  );
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [review, setReview] = useState({ rating: 0, comment: "" });
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  useEffect(() => {
    setIsInWishlist(wishListItems.some((item) => item._id === id));
  }, [wishListItems, id]);

  const availableSizes = React.useMemo(() => {
    if (!sale?.variants) return [];
    return [...new Set(sale.variants.map(v => v.size).filter(Boolean))];
  }, [sale?.variants]);

  const availableColors = React.useMemo(() => {
    if (!sale?.variants) return [];
    return [...new Set(sale.variants.map(v => v.color).filter(Boolean))];
  }, [sale?.variants]);

  useEffect(() => {
    if (availableSizes.length > 0 && !selectedSize) setSelectedSize(availableSizes[0]);
    if (availableColors.length > 0 && !selectedColor) setSelectedColor(availableColors[0]);
  }, [availableSizes, availableColors, selectedSize, selectedColor]);

  const matchedVariant = React.useMemo(() => {
    if (!sale?.variants || sale.variants.length === 0) return null;
    return sale.variants.find(v => {
      const sizeMatch = availableSizes.length === 0 || v.size === selectedSize;
      const colorMatch = availableColors.length === 0 || v.color === selectedColor;
      return sizeMatch && colorMatch;
    });
  }, [sale?.variants, selectedSize, selectedColor, availableSizes, availableColors]);

  const incrementCount = () => setCount((c) => c + 1);
  const decrementCount = () => setCount((c) => (c > 1 ? c - 1 : 1));

  const addToCartHandler = () => {
    if (sale?.variants?.length > 0) {
      if (availableSizes.length > 0 && !selectedSize) return toast.error("Please select a size");
      if (availableColors.length > 0 && !selectedColor) return toast.error("Please select a color");
      if (!matchedVariant) return toast.error("This combination is currently unavailable");
      if (matchedVariant.quantity < count) return toast.error("Not enough variant stock!");
    } else {
      if (sale.stock < count) return toast.error("Stock limited!");
    }

    const cartVariantSku = matchedVariant?.sku || sale._id;
    const exists = cartItems.find((item) => (item.variantSku || item._id) === cartVariantSku);
    if (exists) return toast.error("Item already in cart!");
    
    const cartPayload = {
      ...sale,
      qty: count,
    };

    if (matchedVariant) {
      cartPayload.size = matchedVariant.size;
      cartPayload.color = matchedVariant.color;
      cartPayload.variantSku = matchedVariant.sku;
      cartPayload.stock = matchedVariant.quantity;
      if (matchedVariant.amount) cartPayload.discountPrice = matchedVariant.amount; // Update price
    }

    dispatch(addItemToCart(cartPayload));
    toast.success("🔥 Added to cart!");
  };

  const toggleWishlist = () => {
    if (isInWishlist) {
      dispatch(removeItemFromWishList(sale));
      setIsInWishlist(false);
    } else {
      dispatch(addItemToWishList(sale));
      setIsInWishlist(true);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    const shareData = {
      title: sale.name,
      text: `Check out this deal for ${sale.name} on AbuadSupply!`,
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

  const openReviewModal = () => setIsReviewModalOpen(true);
  const closeReviewModal = () => {
    setIsReviewModalOpen(false);
    setReview({ rating: 0, comment: "" });
  };

  const submitReview = async () => {
    const newReview = {
      user: userInfo,
      rating: review.rating,
      comment: review.comment,
      productId: sale._id,
    };
    try {
      const result = await dispatch(createProductReview(newReview));
      if (result.type === "products/createProductReview/fulfilled") {
        toast.success("Review submitted!");
        closeReviewModal();
        router.reload();
      } else {
        toast.error(result.payload || "You have already reviewed this product.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong");
    }
  };

  if (!sale || error) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p className="text-red-500 text-xl font-bold">{error || "Sale not found!"}</p>
      </div>
    );
  }

  const discountPercent = Math.round(((sale.originalPrice - sale.discountPrice) / sale.originalPrice) * 100);

  return (
    <>
      <Head>
        <title>{sale.name} | Abuad Supply</title>
        <meta name="description" content={sale.description?.replace(/<[^>]*>?/gm, '').slice(0, 160) || 'Check out this flash deal on Abuad Supply'} />
        
        {/* Open Graph / Facebook / WhatsApp */}
        <meta property="og:type" content="product" />
        <meta property="og:title" content={sale.name} />
        <meta property="og:description" content={sale.description?.replace(/<[^>]*>?/gm, '').slice(0, 160) || 'Check out this flash deal on Abuad Supply'} />
        <meta property="og:image" content={sale.images?.[0]?.url || 'https://abuadsupply.com/logo.png'} />
        <meta property="og:url" content={`https://abuadsupply.com/deals/${sale._id}`} />
        <meta property="og:site_name" content="Abuad Supply" />
        
        {/* Product Price Tags for rich previews */}
        <meta property="product:price:amount" content={koboToNaira(sale.discountPrice)} />
        <meta property="product:price:currency" content="NGN" />

        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={sale.name} />
        <meta name="twitter:description" content={sale.description?.replace(/<[^>]*>?/gm, '').slice(0, 160) || 'Check out this flash deal on Abuad Supply'} />
        <meta name="twitter:image" content={sale.images?.[0]?.url || 'https://abuadsupply.com/logo.png'} />
      </Head>
      <Header />
      <main className="bg-gradient-to-br from-gray-50 via-white to-red-50">
        {/* ── Flash Sale Hero Banner – compact ── */}
        <div className="relative bg-gradient-to-r from-red-600 to-orange-500 text-white py-2 sm:py-3 overflow-hidden">
          <div className="absolute inset-0 flex items-center justify-center opacity-10">
            <FaFire className="text-6xl sm:text-8xl animate-pulse" />
          </div>
          <div className="container mx-auto px-3 sm:px-4 flex flex-col sm:flex-row items-center justify-between gap-1 animate-pulse text-sm md:text-xs sm:text-sm">
            <div className="flex items-center gap-1.5">
              <FaBolt className="text-yellow-300 text-base sm:text-2xl" />
              <span className="font-black text-sm sm:text-xl tracking-wider">FLASH SALE</span>
            </div>
            <div className="flex items-center gap-2 sm:gap-4 text-[10px] sm:text-sm">
              <span>🔥 Limited time</span>
              <span>⚡ {discountPercent}% OFF</span>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-2 sm:px-4 py-3 sm:py-6">
          {/* ── Main Product Card – compact ── */}
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
            <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 p-3 sm:p-6">
              {/* Left Column - Images */}
              <div className="lg:w-1/2">
                <div className="relative group">
                  {/* Discount badge – smaller */}
                  <div className="absolute top-3 left-3 z-10 bg-red-600 text-white px-2 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-sm font-bold shadow-lg flex items-center gap-0.5 sm:gap-1">
                    <FaFire className="animate-pulse text-sm md:text-xs sm:text-base" /> -{discountPercent}%
                  </div>
                  <div className="relative h-56 sm:h-64 md:h-80 lg:h-96 w-full overflow-hidden rounded-xl bg-gray-100">
                    <Image
                      src={selectedImage}
                      alt={sale.name}
                      fill
                      className="object-contain transition-transform duration-500 group-hover:scale-110"
                      sizes="(max-width: 768px) 100vw, 50vw"
                    />
                  </div>
                  {/* Thumbnails – smaller */}
                  <div className="flex gap-2 mt-3 justify-center flex-wrap">
                    {sale.images.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedImage(img.url)}
                        className={`relative w-14 h-14 sm:w-20 sm:h-20 rounded-lg overflow-hidden border-2 transition-all ${
                          selectedImage === img.url ? "border-red-500 shadow-lg scale-105" : "border-gray-200"
                        }`}
                      >
                        <Image src={img.url} alt={`thumb ${idx}`} fill className="object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column - Details */}
              <div className="lg:w-1/2 flex flex-col">
                <div className="self-end mb-1 flex items-center gap-2">
                  <button
                    onClick={handleShare}
                    className="p-1.5 rounded-full bg-gray-100 hover:bg-gray-200 transition"
                    aria-label="Share Deal"
                  >
                    <FiShare2 className="text-gray-600 text-2xl sm:text-3xl" />
                  </button>
                  <button
                    onClick={toggleWishlist}
                    className="p-1.5 rounded-full bg-gray-100 hover:bg-gray-200 transition"
                  >
                    {isInWishlist ? (
                      <AiFillHeart className="text-red-500 text-2xl sm:text-3xl" />
                    ) : (
                      <AiOutlineHeart className="text-gray-600 text-2xl sm:text-3xl" />
                    )}
                  </button>
                </div>

                <h1 className="text-xl sm:text-2xl md:text-4xl font-extrabold text-gray-800 mb-1 leading-tight">
                  {sale.name}
                </h1>

                {/* Countdown Timer - compact */}
                <div className="my-2 sm:my-4 bg-gradient-to-r from-red-50 to-orange-50 p-2 sm:p-3 rounded-xl border border-red-200">
                  <div className="flex items-center gap-1.5 text-red-700 font-semibold text-sm md:text-xs sm:text-sm mb-0.5">
                    <FaFire className="animate-pulse" />
                    <span>Offer ends in:</span>
                  </div>
                  <CountdownTimer
                    endDate={sale.saleEnd}
                    textColor="text-red-700"
                    bgColor="bg-transparent"
                    textSize="text-base sm:text-2xl"
                  />
                </div>

                {/* Pricing – smaller */}
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl sm:text-4xl font-black text-red-600">{formatNaira(matchedVariant?.amount || sale.discountPrice)}</span>
                  {sale.originalPrice > (matchedVariant?.amount || sale.discountPrice) && (
                    <>
                      <span className="text-base sm:text-xl text-gray-400 line-through">{formatNaira(sale.originalPrice)}</span>
                      <span className="bg-green-100 text-green-700 text-[10px] sm:text-sm font-bold px-2 md:px-1.5 sm:px-2 py-0.5 rounded-full">
                        Save {formatNaira(sale.originalPrice - (matchedVariant?.amount || sale.discountPrice))}
                      </span>
                    </>
                  )}
                </div>

                {/* Ratings – smaller */}
                <div className="flex items-center gap-1.5 mt-2 text-sm md:text-xs sm:text-sm">
                  <div className="flex text-yellow-500">
                    {[...Array(5)].map((_, i) => (
                      <FaStar key={i} className={i < Math.floor(sale.rating) ? "text-yellow-500" : "text-gray-300"} />
                    ))}
                  </div>
                  <span className="font-semibold">{sale.rating?.toFixed(1)}</span>
                  <span className="text-gray-500">({sale.numReviews || 0} reviews)</span>
                  {sale.sold_out > 0 && <span className="text-gray-500">• {sale.sold_out} sold</span>}
                </div>

                {/* Stock – smaller */}
                <div className="mt-1">
                  <span className={`text-xs sm:text-sm font-bold ${(matchedVariant?.quantity ?? sale.stock) > 0 ? "text-green-600" : "text-red-600"}`}>
                    {(matchedVariant?.quantity ?? sale.stock) > 0 ? `✅ In Stock (${matchedVariant?.quantity ?? sale.stock} left)` : "❌ Sold Out"}
                  </span>
                </div>

                <div className="relative mt-2">
                  <div 
                    className={`text-gray-800 [&_*]:!text-gray-800 text-sm md:text-xs sm:text-sm leading-relaxed prose prose-sm max-w-none transition-all duration-300 overflow-hidden ${isDescriptionExpanded ? 'max-h-none' : 'max-h-32 md:max-h-48'}`}
                    style={!isDescriptionExpanded ? { WebkitMaskImage: 'linear-gradient(to bottom, black 50%, transparent 100%)', maskImage: 'linear-gradient(to bottom, black 50%, transparent 100%)' } : {}}
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(sale.description) }} 
                  />
                  <button 
                    className={`text-emerald-600 font-semibold text-xs hover:underline focus:outline-none flex items-center gap-1 ${!isDescriptionExpanded ? 'absolute bottom-0 left-0 bg-white/80 pr-2 pt-4 w-full text-left' : 'mt-2'}`}
                    onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                  >
                    {isDescriptionExpanded ? "Show less" : "Read more"}
                  </button>
                </div>
                <ProductSpecifications specifications={sale.specifications} />

                {/* Variants Selection */}
                {sale?.variants?.length > 0 && (
                  <div className="mt-4 flex flex-col gap-4">
                    {availableSizes.length > 0 && (
                      <div>
                        <h4 className="text-sm md:text-xs sm:text-sm font-semibold mb-2">Size</h4>
                        <div className="flex flex-wrap gap-2">
                          {availableSizes.map(size => (
                            <button
                              key={size}
                              onClick={() => setSelectedSize(size)}
                              className={`px-3 py-1 text-xs sm:text-sm border rounded-md transition ${selectedSize === size ? 'border-red-600 bg-red-50 text-red-600 font-medium' : 'border-gray-300 hover:border-gray-400'}`}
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
                            const variantWithColor = sale.variants.find(v => v.color === color);
                            const hex = variantWithColor?.colorHex || "#000000";
                            return (
                              <button
                                key={color}
                                onClick={() => setSelectedColor(color)}
                                className={`flex items-center gap-1.5 px-3 py-1 text-xs sm:text-sm border rounded-md transition ${selectedColor === color ? 'border-red-600 bg-red-50 font-medium' : 'border-gray-300 hover:border-gray-400'}`}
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

                {/* Quantity & Actions – compact */}
                <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4">
                  {/* Quantity selector – mini */}
                  <div className="flex items-center justify-between sm:justify-start border rounded-full overflow-hidden shadow-sm w-full sm:w-auto">
                    <button
                      onClick={decrementCount}
                      className="px-3 sm:px-4 py-1.5 md:py-1.5 sm:py-2 bg-gray-100 hover:bg-gray-200 text-base sm:text-xl font-bold transition flex-1 sm:flex-none"
                    >
                      -
                    </button>
                    <span className="px-4 sm:px-6 py-1.5 md:py-1.5 sm:py-2 text-sm sm:text-lg font-semibold text-center min-w-[40px] sm:min-w-[50px]">
                      {count}
                    </span>
                    <button
                      onClick={incrementCount}
                      className="px-3 sm:px-4 py-1.5 md:py-1.5 sm:py-2 bg-gray-100 hover:bg-gray-200 text-base sm:text-xl font-bold transition flex-1 sm:flex-none"
                    >
                      +
                    </button>
                  </div>

                  {/* Add to cart button – compact */}
                  <button
                    onClick={addToCartHandler}
                    className="w-full sm:flex-1 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white font-bold py-2 sm:py-3 px-4 sm:px-6 rounded-full shadow-lg transition transform hover:scale-105 flex items-center justify-center gap-1.5 text-sm md:text-xs sm:text-sm"
                  >
                    <FaShoppingCart className="text-sm sm:text-base" />
                    <span className="truncate">
                      Add to Cart — {formatNaira((matchedVariant?.amount || sale.discountPrice) * count)}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ── Related Products – compact grid ── */}
          <div className="mt-10 sm:mt-16">
            <div className="flex items-center gap-1.5 sm:gap-2 mb-4 sm:mb-6">
              <FaTag className="text-red-500 text-lg sm:text-2xl" />
              <h2 className="text-base sm:text-2xl font-bold text-gray-800">You May Also Like</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-3 md:gap-4">
              {relatedSales?.slice(0, 10).map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* ── Review Modal – responsive ── */}
      <Modal open={isReviewModalOpen} onClose={closeReviewModal}>
        <Box
          sx={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: { xs: "90%", sm: 500 },
            bgcolor: "background.paper",
            boxShadow: 24,
            p: { xs: 3, sm: 4 },
            borderRadius: 3,
          }}
        >
          <h2 className="text-xl sm:text-2xl font-bold mb-3">Leave a Review</h2>
          <div className="flex items-center gap-1.5 mb-3">
            <span className="font-medium text-sm sm:text-base">Rating:</span>
            {[1, 2, 3, 4, 5].map((r) => (
              <FaStar
                key={r}
                className={`cursor-pointer text-2xl sm:text-3xl transition ${
                  review.rating >= r ? "text-yellow-500" : "text-gray-300"
                }`}
                onClick={() => setReview((prev) => ({ ...prev, rating: r }))}
              />
            ))}
          </div>
          <TextField
            fullWidth
            multiline
            rows={4}
            label="Your review"
            value={review.comment}
            onChange={(e) => setReview({ ...review, comment: e.target.value })}
            sx={{ mb: 3 }}
            size="small"
          />
          <div className="flex justify-end gap-2">
            <Button onClick={closeReviewModal} variant="outlined" size="small">
              Cancel
            </Button>
            <Button onClick={submitReview} variant="contained" color="primary" size="small">
              Submit
            </Button>
          </div>
        </Box>
      </Modal>

      <Footer />
    </>
  );
};

export async function getServerSideProps({ params }) {
  const { id } = params;
  const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  try {
    const saleRes = await axios.get(`${baseURL}/api/sales/${id}`).catch(() => null);
    if (!saleRes?.data?.sale) {
      // It might be a product instead of a deal
      const productRes = await axios.get(`${baseURL}/api/products/${id}`).catch(() => null);
      if (productRes?.data?.product) {
        return {
          redirect: {
            destination: `/product/${id}`,
            permanent: false,
          },
        };
      }
      return { notFound: true };
    }
    const sale = saleRes.data.sale;

    const relRes = await axios.get(
      `${baseURL}/api/sales?subSubCategory=${encodeURIComponent(sale.subSubCategory)}`
    );
    const relatedSales = (relRes.data.sales || []).filter((s) => s._id !== id);

    return { props: { sale, relatedSales } };
  } catch (error) {
    console.error("Failed to fetch sale:", error.message);
    return { notFound: true };
  }
}

export default SaleProductDetails;