// AdminSettings.js
import React, { useState } from "react";
import ProfileSettings from "./ProfileSettings";
import GeneralSettings from "./GeneralSettings";
import SecuritySettings from "./SecuritySettings";
import NotificationSettings from "./NotificationSettings";
import AdvancedSettings from "./AdvancedSettings";
import BoostSettings from "./BoostSettings";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const AdminSettings = () => {
  const [activeTab, setActiveTab] = useState("profile");

  return (
    <div className="max-w-5xl mx-auto py-1 px-1 sm:py-2 sm:px-2 md:py-3 md:px-4 lg:py-4 lg:px-6 xl:max-w-6xl">
      <h1 className="text-[10px] sm:text-sm md:text-base lg:text-xl font-bold text-gray-900 leading-tight">Admin Settings</h1>
      <p className="text-[7px] sm:text-xs md:text-sm text-gray-400 mb-1 sm:mb-2 md:mb-3 lg:mb-4">Manage preferences & configs</p>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="border-b border-gray-200 bg-white">
            <TabsList className="h-auto p-0 bg-transparent flex flex-wrap gap-0.5 sm:gap-1 md:gap-1.5 px-1 sm:px-2 md:px-3 lg:px-4 py-1 md:py-1.5 lg:py-2 overflow-x-auto">
              {["profile","general","security","notifications","integrations","advanced","boosts"].map((tab) => (
                <TabsTrigger 
                  key={tab}
                  value={tab}
                  className="data-[state=active]:bg-gray-100 data-[state=active]:text-gray-900 data-[state=active]:shadow-none px-1.5 sm:px-2 md:px-3 lg:px-4 py-0.5 sm:py-1 md:py-1.5 lg:py-2 rounded text-[8px] sm:text-xs md:text-sm font-medium text-gray-500 transition whitespace-nowrap capitalize"
                >
                  {tab}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <div className="p-1 sm:p-2 md:p-3 lg:p-4 xl:p-5">
            <TabsContent value="profile" className="m-0 mt-0">
              <ProfileSettings />
            </TabsContent>
            <TabsContent value="general" className="m-0 mt-0">
              <GeneralSettings />
            </TabsContent>
            <TabsContent value="security" className="m-0 mt-0">
              <SecuritySettings />
            </TabsContent>
            <TabsContent value="notifications" className="m-0 mt-0">
              <NotificationSettings />
            </TabsContent>
            <TabsContent value="integrations" className="m-0 mt-0">
              {/* Integrations settings can go here */}
            </TabsContent>
            <TabsContent value="advanced" className="m-0 mt-0">
              <AdvancedSettings />
            </TabsContent>
            <TabsContent value="boosts" className="m-0 mt-0">
              <BoostSettings />
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminSettings;