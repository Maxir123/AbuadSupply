import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import AllProductsTable from "@/components/admin/AllProductsTable";
import withAdminAuth from "@/lib/withAdminAuth";

const SaleProducts = () => {
  return (
    <AdminLayout active={ 5 }>
      <AllProductsTable />
    </AdminLayout>
  );
};

export default withAdminAuth(SaleProducts);
