import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import AnalyticsOverview from "@/components/admin/AnalyticsOverview";
import withAdminAuth from "@/lib/withAdminAuth";

const Analytics = () => {
  return (
    <AdminLayout active={ 23 }>
      <AnalyticsOverview />
    </AdminLayout>
  );
};

export default withAdminAuth(Analytics);
