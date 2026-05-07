import React from "react";
import Link from "next/link";
import Image from "next/image";

const CategoryBlock = ({ title, products, filterFn }) => {
  const items = products.filter(filterFn).slice(0, 4);

  if (items.length === 0) return null;

  return (
    <div className="bg-white rounded-xl shadow-sm p-4 hover:shadow-md transition">
      <h2 className="text-lg font-bold mb-3 text-gray-800">{title}</h2>

      <div className="grid grid-cols-2 gap-3">
        {items.map((item) => (
          <Link key={item._id} href={`/product/${item._id}`}>
            <div className="cursor-pointer">
              <div className="relative w-full h-[110px] bg-gray-100 rounded-lg overflow-hidden">
                <Image
                  src={item.images?.[0]?.url || "/fallback.png"}
                  alt={item.name}
                  fill
                  className="object-cover"
                />
              </div>
              <p className="text-xs mt-1 text-gray-600 truncate">
                {item.name}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default CategoryBlock;