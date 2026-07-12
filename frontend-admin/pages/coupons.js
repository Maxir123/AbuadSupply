import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import AllCouponsTable from "@/components/admin/AllCouponsTable";
import withAdminAuth from "@/lib/withAdminAuth";

const Coupons = () => {
  return (
    <AdminLayout active={ 9 }>
      <AllCouponsTable />
    </AdminLayout>
  );
};

export default withAdminAuth(Coupons);
