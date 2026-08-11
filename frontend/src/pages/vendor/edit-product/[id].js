import { useRouter } from 'next/router';
import DashboardHeader from "@/components/vendor/layout/DashboardHeader";
import DashboardSideBar from "@/components/vendor/layout/DashboardSideBar";
import EditProduct from '@/components/vendor/EditProduct';
import withVendorAuth from "@/lib/withVendorAuth";

const EditProductPage = () => {
  const router = useRouter();
  const { id } = router.query;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* ── Sticky Top Header ── */}
      <div className="sticky top-0 z-50 flex-shrink-0 bg-white">
        <DashboardHeader active={3} />
      </div>

      <div className="flex flex-1 max-w-full">
        {/* ── Sticky Desktop Sidebar ── */}
        <div className="hidden md:flex flex-shrink-0 w-64 border-r border-gray-200 bg-white sticky top-[64px] h-[calc(100vh-64px)] z-10">
          <DashboardSideBar active={3} />
        </div>

        {/* ── Main Scrollable Content (Native Window Scroll) ── */}
        <div className="flex-1 px-3 sm:px-4 pt-4 sm:pt-6 md:pt-8 pb-24 lg:pb-8">
          <div className="max-w-3xl mx-auto">
            {id ? <EditProduct productId={id} /> : <p className="text-center text-gray-500 py-10">Loading...</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default withVendorAuth(EditProductPage);
