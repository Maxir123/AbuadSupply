import React, { useRef } from "react";
import { FaArrowLeft, FaArrowRight } from "react-icons/fa";
import ProductCard from "@/components/product/ProductCard";
import CountdownTimer from "@/components/ui/CountdownTimer";

const Sale = ({ sales }) => {
  const ref = useRef(null);
  const scroll = (dir) => ref.current?.scrollBy({ left: dir === 'left' ? -200 : 200, behavior: 'smooth' });

  const now = new Date();
  const activeSales = sales?.filter(({ saleStart, saleEnd }) => now >= new Date(saleStart) && now <= new Date(saleEnd));
  if (!activeSales?.length) return null;

  const end = activeSales[0]?.saleEnd;

  return (
    <div className="container mx-auto px-1 py-1 max-w-7xl">
      <div className="bg-white rounded-lg border border-gray-100 p-1 flex flex-col lg:flex-row gap-1">
        {/* Left panel – tiny */}
        <div className="lg:w-1/4 bg-gradient-to-br from-blue-600 to-blue-800 rounded-lg p-1.5 text-white flex flex-col">
          <h2 className="text-xs font-bold">FLASH DEAL</h2>
          <p className="text-[8px] text-blue-100 leading-tight">Hurry! Ends soon.</p>
          {end && <CountdownTimer endDate={end} textColor="text-white" className="text-[10px] bg-white/20 px-1 py-0.5 rounded" />}
          <div className="flex text-[7px] justify-between mt-0.5"><span>Sold 68%</span><span>Limited</span></div>
          <div className="h-1 bg-white/30 rounded-full mt-0.5 overflow-hidden"><div className="h-full bg-white rounded-full" style={{ width: "68%" }} /></div>
          <button className="mt-1 text-[8px] bg-white text-blue-700 font-semibold py-0.5 rounded hover:bg-blue-50 transition">Shop</button>
        </div>

        {/* Right panel – compressed */}
        <div className="lg:w-3/4 relative">
          <button onClick={() => scroll('left')} className="absolute -left-1.5 top-1/2 -translate-y-1/2 z-10 bg-white/80 rounded-full p-0.5 shadow text-[8px]">‹</button>
          <div ref={ref} className="flex overflow-x-auto gap-1 pb-0.5 scrollbar-hide">
            {activeSales.map((p) => (
              <div key={p._id} className="flex-shrink-0 w-[140px] sm:w-[160px]"><ProductCard product={p} isSale saleEndDate={p.saleEnd} /></div>
            ))}
          </div>
          <button onClick={() => scroll('right')} className="absolute -right-1.5 top-1/2 -translate-y-1/2 z-10 bg-white/80 rounded-full p-0.5 shadow text-[8px]">›</button>
        </div>
      </div>
      <style jsx>{`.scrollbar-hide::-webkit-scrollbar{display:none}.scrollbar-hide{-ms-overflow-style:none;scrollbar-width:none}`}</style>
    </div>
  );
};

export default Sale;