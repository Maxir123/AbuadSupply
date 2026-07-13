import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from '@/components/product/ProductCard';

const RankedCarousel = ({ title, section, limit = 10, emptyMessage = "No products found", icon = "✨" }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const scrollContainerRef = useRef(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
        const res = await axios.get(`${baseURL}/api/products/ranked`, {
          params: { section, limit }
        });
        setProducts(res.data.products || []);
      } catch (err) {
        console.error(`Error fetching carousel for section ${section}:`, err);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [section, limit]);

  const scroll = (direction) => {
    if (scrollContainerRef.current) {
      const scrollAmount = direction === 'left' ? -300 : 300;
      scrollContainerRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  if (!loading && products.length === 0) return null;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden my-6">
      <div className="p-4 border-b border-gray-50 flex items-center justify-between bg-gradient-to-r from-gray-50 to-white">
        <h2 className="font-bold text-xl text-gray-800 flex items-center gap-2">
          <span>{icon}</span> {title}
        </h2>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => scroll('left')}
            className="p-1.5 rounded-full bg-white border border-gray-200 hover:bg-emerald-50 hover:text-emerald-600 transition-colors hidden sm:block"
            aria-label="Scroll left"
          >
            <ChevronLeft size={20} />
          </button>
          <button 
            onClick={() => scroll('right')}
            className="p-1.5 rounded-full bg-white border border-gray-200 hover:bg-emerald-50 hover:text-emerald-600 transition-colors hidden sm:block"
            aria-label="Scroll right"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      
      <div className="p-4">
        {loading ? (
          <div className="flex gap-4 overflow-x-auto pb-4 hide-scrollbar">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="min-w-[160px] sm:min-w-[200px] md:min-w-[240px] h-64 bg-gray-100 animate-pulse rounded-lg flex-shrink-0"></div>
            ))}
          </div>
        ) : (
          <div 
            ref={scrollContainerRef}
            className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory hide-scrollbar"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {products.map((product) => (
              <div key={product._id} className="min-w-[160px] sm:min-w-[200px] md:min-w-[240px] flex-shrink-0 snap-start">
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        )}
      </div>
      
      <style jsx>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  );
};

export default RankedCarousel;
