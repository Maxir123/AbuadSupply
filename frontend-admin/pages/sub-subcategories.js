import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import SubSubCategoryTable from "@/components/admin/SubSubCategoryTable";
import withAdminAuth from "@/lib/withAdminAuth";

const SubSubcategories = () => {
  return (
    <AdminLayout active={ 8 }>
      <SubSubCategoryTable />
    </AdminLayout>
  );
};

export default withAdminAuth(SubSubcategories);
