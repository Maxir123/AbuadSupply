import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import AllDisputesTable from "@/components/admin/AllDisputesTable";
import withAdminAuth from "@/lib/withAdminAuth";

const Disputes = () => {
  return (
    <AdminLayout active={16}>
      <AllDisputesTable />
    </AdminLayout>
  );
};

export default withAdminAuth(Disputes);
