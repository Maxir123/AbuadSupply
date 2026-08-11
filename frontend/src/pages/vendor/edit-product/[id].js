import { useRouter } from 'next/router';
import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import EditProduct from '@/components/vendor/EditProduct';
import withVendorAuth from "@/lib/withVendorAuth";

const EditProductPage = () => {
  const router = useRouter();
  const { id } = router.query;

  return (
    <div className="flex flex-col h-dvh bg-gray-50">
      <div className="flex-shrink-0">
        <DashboardHeader active={3} />
      </div>

      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Sidebar – hidden on mobile, visible on md+ */}
        <div className="hidden md:flex flex-shrink-0 h-full border-r border-gray-200 bg-white z-10">          <DashboardSideBar active={3} />
        </div>
        <div className="flex-1 min-h-0 overscroll-contain overflow-y-auto px-3 sm:px-4 py-4 sm:py-6 md:py-8" style={{ WebkitOverflowScrolling: 'touch' }}>
          <div className="max-w-3xl mx-auto">
            {id ? <EditProduct productId={id} /> : <p className="text-center text-gray-500 py-10">Loading...</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(EditProductPage);
