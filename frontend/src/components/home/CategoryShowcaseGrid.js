import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Link from 'next/link';
import Image from 'next/image';

const CategoryShowcaseGrid = ({ title, category }) => {
  const [subCategories, setSubCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTopSubcategories = async () => {
      try {
        const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        const res = await axios.get(`${baseURL}/api/products/ranked`, {
          params: { category, limit: 30 }
        });
        
        const products = res.data.products || [];
        
        // Extract up to 4 unique subcategories and their best product's image
        const subCatMap = new Map();
        for (const p of products) {
          if (p.subCategory && !subCatMap.has(p.subCategory)) {
            const imageUrl = p.images && p.images.length > 0 ? p.images[0].url : '/fallback.png';
            subCatMap.set(p.subCategory, imageUrl);
            if (subCatMap.size === 4) break;
          }
        }

        const formatted = Array.from(subCatMap.entries()).map(([name, image]) => ({
          name,
          image
        }));

        setSubCategories(formatted);
      } catch (err) {
        console.error('Error fetching category showcase:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchTopSubcategories();
  }, [category]);

  if (loading || subCategories.length === 0) return null;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col h-full">
      <div className="p-2 sm:p-4 border-b border-gray-50 flex items-center justify-between">
        <h2 className="font-bold text-sm sm:text-lg text-gray-800">{title}</h2>
      </div>
      
      <div className="p-2 sm:p-4 flex-1">
        <div className="grid grid-cols-2 gap-1.5 sm:gap-3 h-full">
          {subCategories.map((sub, idx) => (
            <Link 
              href={`/search?category=${encodeURIComponent(category)}&subCategory=${encodeURIComponent(sub.name)}`}
              key={idx}
              className="group flex flex-col items-center justify-center bg-gray-50 rounded-lg p-1.5 sm:p-2 hover:bg-emerald-50 transition-colors"
            >
              <div className="relative w-full aspect-square mb-1.5 sm:mb-2 overflow-hidden rounded-md bg-white">
                <Image
                  src={sub.image}
                  alt={sub.name}
                  fill
                  className="object-contain p-2 group-hover:scale-110 transition-transform duration-300"
                  onError={(e) => (e.currentTarget.srcset = '/fallback.png')}
                />
              </div>
              <span className="text-[10px] sm:text-xs font-medium text-gray-600 text-center line-clamp-1 group-hover:text-emerald-600">
                {sub.name}
              </span>
            </Link>
          ))}
        </div>
      </div>

      <div className="p-2 sm:p-3 border-t border-gray-50 bg-gray-50/50 mt-auto">
        <Link 
          href={`/search?category=${encodeURIComponent(category)}`}
          className="text-xs sm:text-sm font-semibold text-emerald-600 hover:text-emerald-700 block text-center"
        >
          Discover more
        </Link>
      </div>
    </div>
  );
};

export default CategoryShowcaseGrid;
