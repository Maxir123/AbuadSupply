import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import AllReturnsTable from "@/components/admin/AllReturnsTable";
import withAdminAuth from "@/lib/withAdminAuth";

const Returns = () => {
  return (
    <AdminLayout active={ 17 }>
      <AllReturnsTable />
    </AdminLayout>
  );
};

export default withAdminAuth(Returns);
