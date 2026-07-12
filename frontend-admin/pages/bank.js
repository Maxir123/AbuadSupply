import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import BankOverview from "@/components/admin/BankOverview";
import withAdminAuth from "@/lib/withAdminAuth";

const BankPage = () => {
  return (
    <AdminLayout active={ 13 }>
      <BankOverview />
    </AdminLayout>
  );
};

export default withAdminAuth(BankPage);
