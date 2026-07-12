import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import CategoryTable from "@/components/admin/CategoryTable";
import withAdminAuth from "@/lib/withAdminAuth";

const Category = () => {
  return (
    <AdminLayout active={ 6 }>
      <CategoryTable />
    </AdminLayout>
  );
};

export default withAdminAuth(Category);
