import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from '@/components/product/ProductCard';

const RankedCarousel = ({ title, section, limit = 10, emptyMessage = "No products found", icon = "✨" }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const ref = useRef(null);

  useEffect(() => {
    const fetch = async () => {
      try {
        const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        const { data: { products: p = [] } } = await axios.get(`${baseURL}/api/products/ranked`, { params: { section, limit } });
        setProducts(p);
      } catch (e) { console.error(e); } finally { setLoading(false); }
    };
    fetch();
  }, [section, limit]);

  const scroll = (dir) => ref.current?.scrollBy({ left: dir === 'left' ? -200 : 200, behavior: 'smooth' });

  if (!loading && !products.length) return null;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-100 my-2">
      <div className="p-1.5 border-b flex justify-between items-center">
        <h2 className="text-xs sm:text-sm font-bold text-gray-800 flex items-center gap-1">
          <span className="text-sm">{icon}</span> {title}
        </h2>
        <div className="flex gap-0.5">
          {['left', 'right'].map(dir => (
            <button key={dir} onClick={() => scroll(dir)} className="p-0.5 rounded-full bg-white border border-gray-200 hover:bg-emerald-50 transition text-[10px] hidden sm:inline-flex items-center justify-center w-5 h-5">
              {dir === 'left' ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
            </button>
          ))}
        </div>
      </div>
      <div className="p-1.5">
        {loading ? (
          <div className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
            {[...Array(4)].map((_, i) => <div key={i} className="min-w-[120px] sm:min-w-[160px] h-40 bg-gray-100 animate-pulse rounded flex-shrink-0" />)}
          </div>
        ) : (
          <div ref={ref} className="flex gap-2 overflow-x-auto pb-1 snap-x snap-mandatory hide-scrollbar" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            {products.map(p => (
              <div key={p._id} className="min-w-[120px] sm:min-w-[160px] md:min-w-[200px] flex-shrink-0 snap-start">
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        )}
      </div>
      <style jsx>{`.hide-scrollbar::-webkit-scrollbar { display: none; }`}</style>
    </div>
  );
};

export default RankedCarousel;