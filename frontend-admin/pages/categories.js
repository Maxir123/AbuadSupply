import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import CategoryManagement from "@/components/admin/CategoryManagement";
import withAdminAuth from "@/lib/withAdminAuth";

const Categories = () => {
  return (
    <AdminLayout active={6}>
      <CategoryManagement />
    </AdminLayout>
  );
};

export default withAdminAuth(Categories);
