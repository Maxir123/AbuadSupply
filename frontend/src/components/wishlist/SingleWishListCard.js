import React from "react";
import { BsCartPlus } from "react-icons/bs";
import { RiCloseLine } from "react-icons/ri";
import Link from "next/link";
import Image from "next/image";
import { formatNaira } from "@/utils/format";

const SingleWishListCard = ({
  data,
  removeFromWishListHandler,
  addToCartHandler,
}) => {
  const totalPrice = parseFloat(data.price ?? data.discountPrice) || 0;

  return (
    <div className="flex items-center gap-1.5 border-b border-gray-100 p-1.5">
      {/* Remove button */}
      <RiCloseLine
        size={12}
        className="cursor-pointer text-gray-400 hover:text-red-500 shrink-0"
        title="Remove from wishlist"
        onClick={() => removeFromWishListHandler(data)}
      />

      {/* Image – smaller */}
      <Link href={`/deals/${data._id}`} className="shrink-0">
        <Image
          src={data?.images?.[0]?.url || "/images/fallbackImage.jpg"}
          alt={data?.name || "Product image"}
          width={48}
          height={48}
          className="w-12 h-12 object-cover rounded border border-gray-100"
        />
      </Link>

      {/* Details – compact */}
      <div className="flex-1 min-w-0">
        <h1 className="text-[9px] font-medium text-gray-800 truncate">
          {data.name}
        </h1>
        <h4 className="text-[10px] font-semibold text-red-500 mt-0.5">
          {formatNaira(totalPrice)}
        </h4>
      </div>

      {/* Add to cart */}
      <BsCartPlus
        size={14}
        className="cursor-pointer text-gray-500 hover:text-blue-600 shrink-0"
        title="Add to cart"
        onClick={() => addToCartHandler(data)}
      />
    </div>
  );
};

export default SingleWishListCard;
