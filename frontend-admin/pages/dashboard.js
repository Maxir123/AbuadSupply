import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import DashboardHero from "@/components/admin/layout/DashboardHero";
import withAdminAuth from "@/lib/withAdminAuth";

const AdminDashboard = () => {
  return (
    <AdminLayout active={"/dashboard"}>
      <DashboardHero />
    </AdminLayout>
  );
};

export default withAdminAuth(AdminDashboard);