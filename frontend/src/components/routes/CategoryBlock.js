import React from "react";
import Link from "next/link";
import Image from "next/image";

const CategoryBlock = ({ title, products, filterFn, linkUrl }) => {
  const items = products.filter(filterFn).slice(0, 4);

  if (items.length === 0) return null;

  return (
    <div className="bg-white rounded-xl shadow-sm p-5 hover:shadow-md transition-shadow flex flex-col h-full border border-gray-100">
      <div className="flex justify-between items-end mb-4">
        <h2 className="text-xl font-bold text-gray-900 tracking-tight">{title}</h2>
      </div>

      <div className="grid grid-cols-2 gap-3 flex-grow">
        {items.map((item) => (
          <Link key={item._id} href={`/product/${item._id}`}>
            <div className="cursor-pointer group flex flex-col h-full">
              <div className="relative w-full h-[120px] bg-gray-50 rounded-lg overflow-hidden border border-gray-100">
                <Image
                  src={item.images?.[0]?.url || "/fallback.png"}
                  alt={item.name}
                  fill
                  className="object-cover group-hover:scale-110 transition-transform duration-500 ease-in-out"
                />
              </div>
              <p className="text-sm mt-2 text-gray-700 truncate group-hover:text-primary-600 transition-colors font-medium">
                {item.name}
              </p>
            </div>
          </Link>
        ))}
      </div>
      
      <div className="mt-4 pt-3 border-t border-gray-50">
        <Link href={linkUrl || "/search"}>
          <span className="text-sm font-semibold text-blue-600 hover:text-blue-800 cursor-pointer">
            Explore more
          </span>
        </Link>
      </div>
    </div>
  );
};

export default CategoryBlock;