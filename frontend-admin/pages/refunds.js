import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import AllRefundsTable from "@/components/admin/AllRefundsTable";
import withAdminAuth from "@/lib/withAdminAuth";

const Refunds = () => {
  return (
    <AdminLayout active={ 11 }>
      <AllRefundsTable />
    </AdminLayout>
  );
};

export default withAdminAuth(Refunds);
