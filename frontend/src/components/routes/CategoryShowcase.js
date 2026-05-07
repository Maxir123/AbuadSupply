import React from "react";
import Link from "next/link";
import Image from "next/image";

const CATEGORY_MAP = [
  { key: "fashion", label: "Fashion" },
  { key: "beauty", label: "Beauty Essentials" },
  { key: "food", label: "Food & Drinks" },
  { key: "accessories", label: "Accessories" },
];

const CategoryShowcase = ({ products = [] }) => {
  // Group products by main category ONLY
  const grouped = CATEGORY_MAP.map((cat) => {
    const items = products
      .filter(
        (p) =>
          p.category?.toLowerCase() === cat.key // ignore subcategories
      )
      .slice(0, 4); // limit to 4 images per category

    return {
      ...cat,
      items,
    };
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 px-4 mt-5">
      {grouped.map((category) => (
        <div
          key={category.key}
          className="bg-white rounded-xl shadow-sm p-4 hover:shadow-md transition"
        >
          {/* Title */}
          <h2 className="text-lg font-bold mb-3 text-gray-800">
            {category.label}
          </h2>

          {/* Image Grid */}
          <div className="grid grid-cols-2 gap-3">
            {category.items.map((item) => (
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

          {/* CTA */}
          <Link href={`/category/${category.key}`}>
            <p className="text-blue-600 text-sm mt-3 hover:underline cursor-pointer">
              Discover more
            </p>
          </Link>
        </div>
      ))}
    </div>
  );
};

export default CategoryShowcase;