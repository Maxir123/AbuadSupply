import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import AllSaleProductsTable from "@/components/admin/AllSaleProductsTable";
import withAdminAuth from "@/lib/withAdminAuth";

const SaleProducts = () => {
  return (
    <AdminLayout active={ 10 }>
      <AllSaleProductsTable />
    </AdminLayout>
  );
};

export default withAdminAuth(SaleProducts);
