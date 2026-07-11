import React, { useEffect } from 'react';
import Header from '@/components/layout/Header';
import ProfileSideBar from '@/components/user/layout/ProfileSideBar';
import withUserAuth from '@/lib/withUserAuth';
import { useDispatch } from 'react-redux';
import { fetchCategories } from '@/redux/slices/categorySlice';
import Wallet from '@/components/user/wallet';
import Head from 'next/head';

const WalletPage = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  return (
    <div className="flex flex-col min-h-screen">
      <Head>
        <title>My Wallet | AbuadSupply</title>
      </Head>
      <Header />
      <div className="flex flex-1 bg-gray-100">
        <div className="w-0 md:w-[100px] lg:w-[330px] bg-white shrink-0">
          <ProfileSideBar active={11} />
        </div>
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <Wallet />
        </div>
      </div>
    </div>
  );
};

export default withUserAuth(WalletPage);