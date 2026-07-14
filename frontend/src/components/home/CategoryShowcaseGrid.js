import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Link from 'next/link';
import Image from 'next/image';

const CategoryShowcaseGrid = ({ title, category }) => {
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        const { data: { products = [] } } = await axios.get(`${baseURL}/api/products/ranked`, { params: { category, limit: 30 } });
        const map = new Map();
        for (const p of products) {
          if (p.subCategory && !map.has(p.subCategory)) {
            map.set(p.subCategory, p.images?.[0]?.url || '/fallback.png');
            if (map.size === 4) break;
          }
        }
        setSubs(Array.from(map.entries()).map(([name, image]) => ({ name, image })));
      } catch (e) { console.error(e); } finally { setLoading(false); }
    };
    fetch();
  }, [category]);

  if (loading || !subs.length) return null;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col h-full">
      <div className="p-1.5 sm:p-3 border-b flex justify-between">
        <h2 className="text-xs sm:text-sm font-bold text-gray-800">{title}</h2>
      </div>
      <div className="p-1.5 sm:p-3 flex-1">
        <div className="grid grid-cols-2 gap-1 sm:gap-2 h-full">
          {subs.map((sub, i) => (
            <Link href={`/search?category=${category}&subCategory=${sub.name}`} key={i} className="group flex flex-col items-center bg-gray-50 rounded-lg p-1 hover:bg-emerald-50 transition">
              <div className="relative w-full aspect-square mb-1 overflow-hidden rounded bg-white">
                <Image src={sub.image} alt={sub.name} fill className="object-contain p-1 group-hover:scale-110 transition duration-300" onError={(e) => e.currentTarget.srcset = '/fallback.png'} />
              </div>
              <span className="text-[8px] sm:text-[10px] font-medium text-gray-600 text-center truncate w-full group-hover:text-emerald-600">{sub.name}</span>
            </Link>
          ))}
        </div>
      </div>
      <div className="p-1 sm:p-2 border-t bg-gray-50/50">
        <Link href={`/search?category=${category}`} className="text-[9px] sm:text-xs font-semibold text-emerald-600 hover:text-emerald-700 block text-center">More</Link>
      </div>
    </div>
  );
};

export default CategoryShowcaseGrid;