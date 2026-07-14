import React from 'react';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProfileSideBar from '@/components/user/layout/ProfileSideBar';
import ChangePassword from '@/components/user/ChangePassword';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

const ChangePasswordPage = () => {
  return (
    <div className="flex flex-col min-h-screen bg-gray-50 text-slate-900">
      <Header />
      
      <div className="flex flex-1 max-w-7xl w-full mx-auto">
        {/* Left Sidebar - Sticky on Desktop, hidden cleanly on mobile */}
        <aside className="hidden md:block w-64 lg:w-72 bg-white border-r border-gray-200 shrink-0 sticky top-0 h-[calc(100vh-64px)] overflow-y-auto custom-scrollbar">
          <ProfileSideBar active={6} />
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-2.5 sm:p-6 lg:p-8 w-full">
          {/* Mobile-Only Top Navigation Escape Hatch */}
          <div className="md:hidden flex items-center justify-between bg-white p-3 rounded-xl border border-gray-100 shadow-2xs mb-3">
            <Link
              href="/user/profile"
              className="inline-flex items-center text-xs font-bold text-slate-700 hover:text-emerald-600 transition-colors"
              aria-label="Back to Account"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5 text-slate-500" />
              <span>Account Menu</span>
            </Link>
            
            <div className="flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider">
              <ShieldCheck className="w-3 h-3" />
              <span>Security</span>
            </div>
          </div>

          {/* Desktop Section Title */}
          <div className="hidden md:flex items-center justify-between mb-6 pb-4 border-b border-gray-200">
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                Change Password
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Update your account credentials to keep your campus store account secure.
              </p>
            </div>
            <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold border border-emerald-100">
              <ShieldCheck className="w-4 h-4" />
              <span>Secure Session</span>
            </div>
          </div>

          {/* Core Component Wrapper - High density for mobile */}
          <div className="bg-white md:rounded-2xl md:shadow-xs md:border md:border-gray-100 md:p-6 w-full max-w-2xl">
            <ChangePassword />
          </div>
        </main>
      </div>

      <Footer />
    </div>
  );
};

export default ChangePasswordPage;