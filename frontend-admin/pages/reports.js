import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import AllReportsTable from "@/components/admin/AllReportsTable";
import withAdminAuth from "@/lib/withAdminAuth";

const Reports = () => {
  return (
    <AdminLayout active={ 16 }>
      <AllReportsTable />
    </AdminLayout>
  );
};

export default withAdminAuth(Reports);
