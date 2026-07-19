import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Link from 'next/link';
import Image from 'next/image';

const CategoryShowcaseGrid = ({ title, category }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        const { data } = await axios.get(`${baseURL}/api/products/ranked`, {
          params: { category, limit: 4 },
        });
        setProducts(data.products?.slice(0, 4) || []);
      } catch (error) {
        console.error('Failed to fetch category products:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [category]);

  if (loading) {
    return (
      <div className="max-w-xs bg-white rounded-xl shadow-sm border border-gray-100 p-2.5">
        <div className="flex justify-between items-center mb-2">
          <div className="h-3 w-16 bg-gray-200 rounded animate-pulse" />
          <div className="h-2 w-10 bg-gray-200 rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="space-y-1">
              <div className="aspect-square bg-gray-100 rounded-md animate-pulse" />
              <div className="h-2 bg-gray-200 rounded w-3/4 animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!products.length) return null;

  return (
    <div className="max-w-xs bg-white rounded-xl shadow-sm border border-gray-100/80 overflow-hidden">
      {/* Header with inline "View all" link */}
      <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-gray-100/80">
        <h2 className="text-[10px] font-semibold text-gray-800 tracking-tight uppercase">
          {title}
        </h2>
        <Link
          href={`/search?category=${category}`}
          className="text-[9px] font-medium text-emerald-600 hover:text-emerald-700 transition-colors whitespace-nowrap ml-2"
        >
          See all →
        </Link>
      </div>

      {/* 2x2 Grid – super compact */}
      <div className="grid grid-cols-2 gap-1.5 p-2">
        {products.map((product) => (
          <Link
            href={`/product/${product._id}`}
            key={product._id}
            className="group block space-y-0.5"
          >
            <div className="relative aspect-square overflow-hidden rounded-md bg-gray-50 transition-shadow group-hover:ring-2 group-hover:ring-emerald-400/50">
              <Image
                src={product.images?.[0]?.url || '/fallback.png'}
                alt={product.name || 'Product'}
                fill
                className="object-cover transition-transform duration-300 group-hover:scale-105"
                sizes="(max-width: 640px) 50vw, 25vw"
                onError={(e) => {
                  e.currentTarget.src = '/fallback.png';
                }}
              />
            </div>
            <h3 className="text-[9px] leading-tight font-medium text-gray-700 truncate group-hover:text-emerald-600 transition-colors">
              {product.name}
            </h3>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default CategoryShowcaseGrid;