import React from 'react';
import withAdminAuth from '@/lib/withAdminAuth';
import DashboardHeader from '@/components/admin/layout/DashboardHeader';
import DashboardSideBar from '@/components/admin/layout/DashboardSidebar';
import AdminSettings from '@/components/admin/Settings/AdminSettings';

const Settings = () => {
  return (
    <div className="flex flex-col h-screen bg-background text-foreground select-none">
      {/* Fixed Sticky Header */}
      <DashboardHeader />

      {/* Main Container Shell – Independent Scrolling Pane */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Sidebar – Hidden on mobile, visible on md+ (768px and up) */}
        <aside className="hidden md:block bg-card border-r border-border shrink-0 z-10 overflow-y-auto">
          <DashboardSideBar active={14} />
        </aside>

        {/* Scrollable Main Content Area */}
        <main className="flex-1 min-w-0 overflow-y-auto p-2 sm:p-4 md:p-6 lg:p-8 w-full">
          <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">
            <AdminSettings />
          </div>
        </main>
      </div>
    </div>
  );
};

export default withAdminAuth(Settings);