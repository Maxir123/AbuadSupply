import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import MinimalProductCard from '@/components/product/MinimalProductCard';

const SalesCarousel = ({
  title,
  section,
  limit = 10,
  emptyMessage = 'No products found',
  icon = '✨',
}) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [isMoved, setIsMoved] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const { data } = await axios.get(`/api/sales`);

        // Filter out expired sales
        const now = new Date();
        const activeSales = (data.sales || []).filter(sale => {
          const end = sale.saleEnd ? new Date(sale.saleEnd) : null;
          return !end || end >= now;
        });

        // Limit the sales shown
        setProducts(activeSales.slice(0, limit));
      } catch (error) {
        console.error('Failed to fetch ranked products:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [section, limit]);

  const scroll = (direction) => {
    if (!containerRef.current) return;
    const { current } = containerRef;
    const scrollAmount = current.clientWidth * 0.75;
    current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  // Mouse-only drag-to-scroll (desktop). Touch devices use native scrolling.
  const handleMouseDown = (e) => {
    setIsDragging(true);
    setIsMoved(false);
    setStartX(e.pageX - containerRef.current.offsetLeft);
    setScrollLeft(containerRef.current.scrollLeft);
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    e.preventDefault();
    const x = e.pageX - containerRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    if (Math.abs(walk) > 5) setIsMoved(true);
    containerRef.current.scrollLeft = scrollLeft - walk;
  };

  const handleMouseUp = () => setIsDragging(false);

  if (!loading && !products.length) return null;

  return (
    <div className="relative bg-white rounded-xl shadow-sm border border-gray-100/80 overflow-hidden group">
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100/80">
        <h2 className="text-xs font-semibold text-gray-800 tracking-tight uppercase flex items-center gap-1.5">
          <span className="text-sm">{icon}</span>
          {title}
        </h2>
        <div className="flex items-center gap-2">
          <Link
            href={`/search?section=${section || 'sales'}`}
            className="text-xs font-medium text-emerald-600 active:text-emerald-700 transition-colors whitespace-nowrap md:hidden"
          >
            See all →
          </Link>
          <div className="hidden md:flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <button
              onClick={() => scroll('left')}
              className="p-1 rounded-full bg-gray-100/80 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-colors"
              aria-label="Scroll left"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => scroll('right')}
              className="p-1 rounded-full bg-gray-100/80 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-colors"
              aria-label="Scroll right"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className="relative pt-3 pb-2 px-3">
        <div
          ref={containerRef}
          className={`flex gap-4 overflow-x-auto pb-2 hide-scrollbar select-none ${
            isDragging ? 'snap-none' : 'snap-x snap-mandatory scroll-smooth'
          }`}
          style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            WebkitOverflowScrolling: 'touch',
          }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {loading
            ? Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="w-[160px] sm:w-[200px] md:w-[220px] flex-none snap-start"
                >
                  <div className="bg-gray-100 rounded-lg aspect-square w-full mb-2 animate-pulse" />
                  <div className="space-y-1.5">
                    <div className="h-3 bg-gray-100 rounded w-4/5" />
                    <div className="h-4 bg-gray-200 rounded w-1/2" />
                  </div>
                </div>
              ))
            : products.map((product) => (
                <div
                  key={product._id}
                  className="w-[160px] sm:w-[200px] md:w-[220px] flex-none snap-start"
                  onClick={(e) => {
                    if (isMoved) {
                      e.preventDefault();
                      e.stopPropagation();
                    }
                  }}
                >
                  <MinimalProductCard product={product} />
                </div>
              ))}
        </div>
      </div>

      <style jsx>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  );
};

export default SalesCarousel;