import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const Lottie = dynamic(() => import("react-lottie"), { ssr: false });

const Loader = ({ text = "Loading..." }) => {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) return null;

  const defaultOptions = {
    loop: true,
    autoplay: true,
    animationData: require("../../../public/animations/1700172454721.json"),
    rendererSettings: {
      preserveAspectRatio: "xMidYMid slice",
    },
  };

  return (
    <div className="h-64 w-full flex flex-col items-center justify-center bg-gray-50/80">
      <div className="bg-white p-3 rounded-lg shadow-sm">
        <Lottie options={defaultOptions} width={100} height={100} />
      </div>
      <p className="mt-2 text-[10px] text-gray-500 font-medium animate-pulse">
        {text}
      </p>
      <div className="flex gap-0.5 mt-1">
        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0.2s]" />
        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0.4s]" />
      </div>
    </div>
  );
};

export default Loader;