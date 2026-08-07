import React from 'react';
import { useRouter } from 'next/router';
import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import EditProduct from '@/components/vendor/EditProduct';
import withVendorAuth from "@/lib/withVendorAuth";

const EditProductPage = () => {
  const router = useRouter();
  const { id } = router.query;

  return (
    <div className="flex bg-gray-50 min-h-screen">
      <DashboardSideBar />
      <div className="flex-1 lg:ml-[250px] flex flex-col h-screen overflow-hidden">
        <DashboardHeader />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 bg-gray-50/50">
          <div className="max-w-5xl mx-auto">
            {id ? <EditProduct productId={id} /> : <p>Loading...</p>}
          </div>
        </main>
      </div>
    </div>
  );
};

export default withVendorAuth(EditProductPage);
