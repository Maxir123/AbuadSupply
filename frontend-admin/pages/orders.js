import React from "react";
import AdminLayout from '@/components/admin/AdminLayout';
import AllOrdersTable from '@/components/admin/AllOrdersTable';
import withAdminAuth from '@/lib/withAdminAuth';

const Orders = () => {
  return (
    <AdminLayout active="/orders">
      <AllOrdersTable />
    </AdminLayout>
  );
};

export default withAdminAuth(Orders);


