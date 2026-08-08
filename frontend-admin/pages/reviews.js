import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import AllReviewsTable from "@/components/admin/AllReviewsTable";
import withAdminAuth from "@/lib/withAdminAuth";

const Reviews = () => {
  return (
    <AdminLayout active={17}>
      <AllReviewsTable />
    </AdminLayout>
  );
};

export default withAdminAuth(Reviews);
