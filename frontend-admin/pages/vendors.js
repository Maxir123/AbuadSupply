import React, { useState } from 'react';
import { Box, Tabs, Tab } from '@mui/material';
import withAdminAuth from '@/lib/withAdminAuth';
import DashboardHeader from '@/components/admin/layout/DashboardHeader';
import DashboardSideBar from '@/components/admin/layout/DashboardSidebar';
import AllVendorsTable from '@/components/admin/AllVendorsTable';
import AllVendorApplicationsTable from '@/components/admin/AllVendorApplicationsTable';

const Vendors = () => {
  const [activeTab, setActiveTab] = useState(0);

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  return (
    <div className="flex flex-col h-screen">
      <DashboardHeader />

      <div className="flex flex-1 overflow-hidden bg-gray-100">
        <div className="hidden 800px:block">
          <DashboardSideBar active={3} />
        </div>

        <div className="flex-1 overflow-y-auto">
          <Box sx={{ p: 3 }}>
            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
              <Tabs value={activeTab} onChange={handleTabChange} aria-label="vendor management tabs">
                <Tab label="Approved Vendors" />
                <Tab label="Vendor Applications" />
              </Tabs>
            </Box>

            {activeTab === 0 && <AllVendorsTable />}
            {activeTab === 1 && <AllVendorApplicationsTable />}
          </Box>
        </div>
      </div>
    </div>
  );
};

export default withAdminAuth(Vendors);
