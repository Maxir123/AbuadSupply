import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import withAdminAuth from "@/lib/withAdminAuth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AllVendorsTable from "@/components/admin/AllVendorsTable";
import AllVendorApplicationsTable from "@/components/admin/AllVendorApplicationsTable";

const Vendors = () => {
  return (
    <AdminLayout active={3}>
      <div className="p-2 sm:p-4 md:p-6 space-y-4 sm:space-y-6 select-none">
        {/* ── Page Header ── */}
        <div className="flex flex-col gap-0.5">
          <h1 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-foreground">
            Vendors Management
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Monitor registered marketplace stores and review incoming vendor applications.
          </p>
        </div>
        
        {/* ── Responsive Tabs Section ── */}
        <Tabs defaultValue="approved" className="w-full">
          <div className="w-full overflow-x-auto pb-1 no-scrollbar">
            <TabsList className="h-9 sm:h-10 bg-muted/60 p-1 gap-1 justify-start w-full sm:w-auto inline-flex mb-2 sm:mb-4">
              <TabsTrigger 
                value="approved" 
                className="text-xs sm:text-sm px-3 sm:px-5 py-1.5 h-7 sm:h-8 data-[state=active]:bg-background data-[state=active]:shadow-2xs rounded-md transition-all flex-1 sm:flex-initial whitespace-nowrap font-medium"
              >
                Approved Vendors
              </TabsTrigger>
              <TabsTrigger 
                value="applications" 
                className="text-xs sm:text-sm px-3 sm:px-5 py-1.5 h-7 sm:h-8 data-[state=active]:bg-background data-[state=active]:shadow-2xs rounded-md transition-all flex-1 sm:flex-initial whitespace-nowrap font-medium"
              >
                Vendor Applications
              </TabsTrigger>
            </TabsList>
          </div>
          
          {/* ── Tab Contents ── */}
          <TabsContent value="approved" className="mt-0 focus-visible:outline-none focus-visible:ring-0">
            <AllVendorsTable />
          </TabsContent>
          
          <TabsContent value="applications" className="mt-0 focus-visible:outline-none focus-visible:ring-0">
            <AllVendorApplicationsTable />
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
};

export default withAdminAuth(Vendors);