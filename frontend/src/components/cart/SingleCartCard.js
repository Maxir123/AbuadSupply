import React, { useState } from "react";
import { HiOutlineMinus, HiPlus } from "react-icons/hi";
import { RxCross1 } from "react-icons/rx";
import { toast } from "react-toastify";
import Link from "next/link";
import Image from "next/image";
import { formatNaira } from "@/utils/format";

const SingleCartCard = ({ data, quantityChangeHandler, removeFromCartHandler }) => {
  const [value, setValue] = useState(data.qty);
  const currentPrice = parseFloat(data.price ?? data.discountPrice) || 0;
  const originalPrice = parseFloat(data.compareAtPrice ?? data.originalPrice) || 0;
  const finalPrice = currentPrice;
  const totalPrice = finalPrice * value;

  const increment = () => {
    if (data.stock < value + 1) {
      toast.error(`Only ${data.stock} left!`);
    } else {
      const newQty = value + 1;
      setValue(newQty);
      quantityChangeHandler({ ...data, qty: newQty });
    }
  };

  const decrement = () => {
    if (value === 1) {
      removeFromCartHandler(data);
    } else {
      const newQty = value - 1;
      setValue(newQty);
      quantityChangeHandler({ ...data, qty: newQty });
    }
  };

  const vendorName = data?.vendor?.name || data?.shop?.name || "Vendor";
  const vendorAvatar = data?.vendor?.avatar?.url || data?.shop?.logo?.url || "/images/store-backup.png";
  const productName = data?.name || "Product";
  const imageUrl = data?.images?.[0]?.url || "/images/fallbackImage.jpg";

  return (
    <div className="bg-white rounded-lg border border-gray-100 hover:shadow-sm transition p-1.5 mb-1.5">
      {/* Vendor row – ultra compact */}
      <div className="flex items-center gap-1.5 mb-1.5 pb-1 border-b border-gray-100">
        <Link href={`/vendor/${data?.vendor?._id}`} className="flex items-center gap-1.5 group">
          <div className="relative w-5 h-5 rounded-full overflow-hidden">
            <Image
              src={vendorAvatar}
              alt={vendorName}
              fill
              className="object-cover"
            />
          </div>
          <span className="text-[9px] text-gray-600 group-hover:text-blue-600 transition truncate max-w-[80px]">
            {vendorName}
          </span>
        </Link>
      </div>

      {/* Product row – compact */}
      <div className="flex gap-2">
        {/* Image – smaller */}
        <Link href={data.saleStart || data.saleEnd || data.isSale ? `/deals/${data._id}` : `/product/${data._id}`} className="flex-shrink-0">
          <div className="relative w-14 h-14 sm:w-16 sm:h-16 bg-gray-50 rounded-lg overflow-hidden">
            <Image
              src={imageUrl}
              alt={productName}
              fill
              className="object-contain p-0.5"
              sizes="56px"
            />
          </div>
        </Link>

        {/* Details – tighter */}
        <div className="flex-1 min-w-0">
          <Link href={data.saleStart || data.saleEnd || data.isSale ? `/deals/${data._id}` : `/product/${data._id}`}>
            <h4 className="text-[10px] sm:text-xs font-medium text-gray-800 line-clamp-1 hover:text-blue-600 transition">
              {productName}
            </h4>
          </Link>
          {(data.size || data.color) && (
            <div className="flex gap-1 mt-0.5 text-[9px] text-gray-500">
              {data.size && <span className="bg-gray-100 px-1 py-0.5 rounded">Size: {data.size}</span>}
              {data.color && <span className="bg-gray-100 px-1 py-0.5 rounded flex items-center gap-1">
                Color: <span className="w-2 h-2 rounded-full inline-block border" style={{ backgroundColor: data.colorHex || '#000' }}></span> {data.color}
              </span>}
            </div>
          )}
          
          <div className="flex flex-wrap items-center justify-between gap-1 mt-1">
            <div className="flex items-center gap-1">
              <span className="text-[10px] sm:text-xs font-bold text-gray-900">
                {formatNaira(finalPrice)}
              </span>
              {originalPrice > currentPrice && (
                <span className="text-[8px] text-gray-400 line-through">
                  {formatNaira(originalPrice)}
                </span>
              )}
            </div>

            {/* Quantity – mini */}
            <div className="flex items-center gap-1">
              <button
                onClick={decrement}
                className="w-5 h-5 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition"
                aria-label="Decrease quantity"
              >
                <HiOutlineMinus size={10} className="text-gray-600" />
              </button>
              <span className="w-6 text-center text-[10px] font-medium">{value}</span>
              <button
                onClick={increment}
                className="w-5 h-5 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition"
                aria-label="Increase quantity"
                disabled={value >= data.stock}
              >
                <HiPlus size={10} className="text-gray-600" />
              </button>
            </div>
          </div>

          {/* Subtotal – compact */}
          <div className="flex justify-between items-center mt-1 pt-0.5 border-t border-dashed border-gray-100">
            <span className="text-[8px] text-gray-400">Subtotal:</span>
            <span className="text-[9px] font-semibold text-blue-600">
              {formatNaira(totalPrice)}
            </span>
          </div>

          {/* Stock warning – tiny */}
          {data.stock > 0 && data.stock < 5 && (
            <p className="text-[7px] text-orange-500 mt-0.5 flex items-center gap-0.5">
              ⚡ Only {data.stock} left
            </p>
          )}
        </div>

        {/* Remove – smaller */}
        <button
          onClick={() => removeFromCartHandler(data.variantSku ? `${data._id}:${data.variantSku}` : data._id)}
          className="flex-shrink-0 text-gray-300 hover:text-red-500 transition"
          aria-label="Remove item"
        >
          <RxCross1 size={14} />
        </button>
      </div>
    </div>
  );
};

export default SingleCartCard;
