import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import withAdminAuth from "@/lib/withAdminAuth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AllVendorsTable from "@/components/admin/AllVendorsTable";
import AllVendorApplicationsTable from "@/components/admin/AllVendorApplicationsTable";

const Vendors = () => {
  return (
    <AdminLayout active={3}>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Vendors</h1>
          <p className="text-muted-foreground">Manage your vendors and vendor applications.</p>
        </div>
        
        <Tabs defaultValue="approved" className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="approved">Approved Vendors</TabsTrigger>
            <TabsTrigger value="applications">Vendor Applications</TabsTrigger>
          </TabsList>
          
          <TabsContent value="approved">
            <AllVendorsTable />
          </TabsContent>
          
          <TabsContent value="applications">
            <AllVendorApplicationsTable />
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
};

export default withAdminAuth(Vendors);
