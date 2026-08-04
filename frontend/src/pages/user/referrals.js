import React from 'react';
import Header from '@/components/layout/Header';
import ProfileSideBar from '@/components/user/layout/ProfileSideBar';
import withUserAuth from '@/lib/withUserAuth';
import ReferralsDashboard from '@/components/user/referrals';

const PaymentMethodPage = () => {
  return (
          <div className="flex flex-col h-dvh bg-gray-50">
      <Header />
      <div className="flex flex-1 min-h-0 overflow-hidden">

        {/* Sidebar – hidden on mobile, visible on md+ */}
        <div className="hidden md:block w-[100px] lg:w-[280px] bg-white shrink-0 border-r border-gray-200">
          <ProfileSideBar active={5} />
        </div>
        <div className="flex-1 min-h-0 overscroll-contain overflow-y-auto px-2 sm:px-4 py-2 sm:py-6 md:py-8" style={{ WebkitOverflowScrolling: 'touch' }}>
          <ReferralsDashboard />
        </div>
      </div>
    </div>
  );
};

export default withUserAuth(PaymentMethodPage);