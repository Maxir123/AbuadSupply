import React from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import VendorLayout from '@/components/vendor/layout/VendorLayout';
import EditProduct from '@/components/vendor/EditProduct';
import withVendorAuth from '@/components/vendor/withVendorAuth';

const EditProductPage = () => {
  const router = useRouter();
  const { id } = router.query;

  return (
    <VendorLayout>
      <Head>
        <title>Edit Product | Vendor Dashboard</title>
      </Head>
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Edit Product</h1>
              <p className="text-sm sm:text-base text-gray-500 mt-1">Update your product details, variants, and specifications.</p>
            </div>
          </div>
          {id ? <EditProduct productId={id} /> : <div>Loading...</div>}
        </div>
      </div>
    </VendorLayout>
  );
};

export default withVendorAuth(EditProductPage);
