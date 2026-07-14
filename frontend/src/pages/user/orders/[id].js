// pages/orders.js
import React from 'react';
import OrderDetails from '@/components/user/OrderDetails';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

const SingleOrderPage = () => {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <main className="flex-1 container mx-auto px-2 sm:px-4 py-2 sm:py-6 md:py-8">
        <OrderDetails />
      </main>
      <Footer />
    </div>
  );
};

export default SingleOrderPage;