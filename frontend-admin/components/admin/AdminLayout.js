import React from 'react';
import DashboardHeader from './layout/DashboardHeader';
import DashboardSidebar from './layout/DashboardSidebar';

const AdminLayout = ({ children, active }) => {
  return (
    <div className='flex h-screen overflow-hidden bg-background text-foreground'>
      <DashboardSidebar active={active} />
      <div className='relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden'>
        <DashboardHeader />
        <main className="p-4 md:p-6 lg:p-8 flex-1">{children}</main>
      </div>
    </div>
  );
};

export default AdminLayout;
