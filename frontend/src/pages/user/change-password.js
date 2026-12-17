import React from 'react';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import ProfileSideBar from '@/components/user/layout/ProfileSideBar';
import ChangePassword from '@/components/user/ChangePassword';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

const ChangePasswordPage = () => {
  return (
    <div className="flex flex-col h-dvh bg-gray-50 text-slate-900">
      <Header />
      
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Sidebar – hidden on mobile, visible on md+ */}
        <div className="hidden md:block w-[100px] lg:w-[280px] bg-white shrink-0 border-r border-gray-200">
          <ProfileSideBar active={6} />
        </div>

        {/* Main Content Area */}
        <main className="flex-1 min-h-0 overscroll-contain overflow-y-auto px-2 sm:px-4 py-2 sm:py-6 md:py-8 w-full" style={{ WebkitOverflowScrolling: 'touch' }}>
          {/* Mobile-Only Top Navigation Escape Hatch */}
          <div className="md:hidden flex items-center justify-between bg-white p-3 rounded-xl border border-gray-100 shadow-2xs mb-3">
            <Link
              href="/user/profile"
              className="inline-flex items-center text-sm md:text-xs font-bold text-slate-700 hover:text-emerald-600 transition-colors"
              aria-label="Back to Account"
            >
              <ArrowLeft className="w-5 md:w-4 h-5 md:h-4 mr-1.5 text-slate-500" />
              <span>Account Menu</span>
            </Link>
            
            <div className="flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider">
              <ShieldCheck className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3" />
              <span>Security</span>
            </div>
          </div>

          {/* Desktop Section Title */}
          <div className="hidden md:flex items-center justify-between mb-6 pb-4 border-b border-gray-200">
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                Change Password
              </h1>
              <p className="text-sm md:text-xs sm:text-sm text-slate-500 mt-0.5">
                Update your account credentials to keep your campus store account secure.
              </p>
            </div>
            <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-3 py-1.5 md:py-1 rounded-full text-sm md:text-xs font-bold border border-emerald-100">
              <ShieldCheck className="w-5 md:w-4 h-5 md:h-4" />
              <span>Secure Session</span>
            </div>
          </div>

          {/* Core Component Wrapper – stripped of redundant outer card styles */}
          <div className="w-full">
            <ChangePassword />
          </div>
        </main>
      </div>
    </div>
  );
};

export default ChangePasswordPage;