import React, { useEffect, useState } from "react";

const Loader = () => {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) return null;

  return (
    <div className="w-full h-dvh flex flex-col items-center justify-center bg-white text-gray-800">
      <div className="relative flex items-center justify-center">
        {/* Outer spinning ring */}
        <div className="w-16 h-16 border-4 border-gray-200 border-t-[#d02222] rounded-full animate-spin"></div>
        {/* Inner static dot */}
        <div className="absolute w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 bg-[#d02222] rounded-full animate-pulse"></div>
      </div>
      
      {/* Loading text */}
      <p className="mt-6 text-sm md:text-base font-semibold tracking-wider text-gray-600 animate-pulse">
        Loading...
      </p>
    </div>
  );
};

export default Loader;