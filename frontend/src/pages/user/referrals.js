import React from 'react';
import Header from '@/components/layout/Header';
import ProfileSideBar from '@/components/user/layout/ProfileSideBar';
import withUserAuth from '@/lib/withUserAuth';
import ReferralsDashboard from '@/components/user/referrals';

const PaymentMethodPage = () => {
  return (
    <div className="flex flex-col h-screen">
      <Header />
      <div className="flex flex-1 overflow-hidden bg-gray-100">
        <div className="w-0 md:w-[100px] lg:w-[330px] bg-white shrink-0">
          <ProfileSideBar active={8} />
        </div>
        <div className="flex-1 py-10 p-2 overflow-y-auto">
          <ReferralsDashboard />
        </div>
      </div>
    </div>
  );
};

export default withUserAuth(PaymentMethodPage);