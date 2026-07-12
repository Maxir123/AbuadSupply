import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import AllCustomersTable from "@/components/admin/AllCustomersTable";
import withAdminAuth from "@/lib/withAdminAuth";

const Customers = () => {
  return (
    <AdminLayout active={ 2 }>
      <AllCustomersTable />
    </AdminLayout>
  );
};

export default withAdminAuth(Customers);
