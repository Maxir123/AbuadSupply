import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import ManageAdmins from "@/components/admin/ManageAdmins";
import withSuperAdminAuth from "@/lib/withSuperAdminAuth";

const ManageAdminsPage = () => {
  return (
    <AdminLayout active={30}>
      <ManageAdmins />
    </AdminLayout>
  );
};

export default withSuperAdminAuth(ManageAdminsPage);
