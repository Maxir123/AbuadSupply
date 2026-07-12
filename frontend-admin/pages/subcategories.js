import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import SubcategoryTable from "@/components/admin/SubcategoryTable";
import withAdminAuth from "@/lib/withAdminAuth";

const SubCategories = () => {
  return (
    <AdminLayout active={ 7 }>
      <SubcategoryTable />
    </AdminLayout>
  );
};

export default withAdminAuth(SubCategories);
