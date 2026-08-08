import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import PlatformBankingInfo from "@/components/admin/PlatformBankingInfo";
import withSuperAdminAuth from "@/lib/withSuperAdminAuth";

const PlatformBankingPage = () => {
  return (
    <AdminLayout active={29}>
      <PlatformBankingInfo />
    </AdminLayout>
  );
};

export default withSuperAdminAuth(PlatformBankingPage);
