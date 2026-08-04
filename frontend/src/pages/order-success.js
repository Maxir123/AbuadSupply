import React, { useEffect } from 'react';
import Lottie from 'react-lottie';
import animationData from '../../public/animations/24151-ecommerce-animation.json';
import { useRouter } from 'next/router';
import Link from 'next/link';

const OrderSuccess = () => {
  const router = useRouter();

  const defaultOptions = {
    loop: true,
    autoplay: true,
    animationData: animationData,
    rendererSettings: {
      preserveAspectRatio: 'xMidYMid slice',
    },
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      router.push('/user/orders');
    }, 3000);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 px-4 py-6 sm:px-6 sm:py-8 md:p-6">
      {/* Lottie – smaller on mobile, larger on desktop */}
      <div className="mb-4 sm:mb-6 md:mb-8">
        <Lottie
          options={defaultOptions}
          height={200}
          width={200}
          className="sm:h-[300px] sm:w-[300px] md:h-[350px] md:w-[350px] lg:h-[400px] lg:w-[400px]"
        />
      </div>

      <div className="text-center max-w-sm sm:max-w-md w-full">
        <h1 className="text-xl sm:text-2xl md:text-3xl font-semibold text-gray-800 mb-2 sm:mb-3 md:mb-4">
          Your order was placed successfully!
        </h1>
        <p className="text-sm sm:text-base md:text-lg text-gray-600 mb-4 sm:mb-5 md:mb-6">
          Thank you for your purchase. You will receive an email with your order details shortly.
        </p>
        <Link href="/" passHref>
          <button className="px-4 sm:px-5 md:px-6 py-1.5 md:py-1.5 sm:py-2 md:py-2.5 bg-blue-500 text-white font-semibold rounded-lg shadow-md hover:bg-blue-600 transition duration-300 text-sm sm:text-base">
            Continue Shopping
          </button>
        </Link>
      </div>
    </div>
  );
};

export default OrderSuccess;