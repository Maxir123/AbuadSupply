import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import withAdminAuth from "@/lib/withAdminAuth";
import SubSubCategoryTable from "@/components/admin/SubSubcategoryTable";

const SubSubcategories = () => {
  return (
    <AdminLayout active={ 8 }>
      <SubSubCategoryTable />
    </AdminLayout>
  );
};

export default withAdminAuth(SubSubcategories);
