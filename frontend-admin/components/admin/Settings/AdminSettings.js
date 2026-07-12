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
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold mb-2 text-gray-900">Admin Settings</h1>
      <p className="text-sm text-gray-500 mb-6">
        Manage your account preferences and configurations
      </p>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="border-b border-gray-200 bg-white">
            <TabsList className="h-auto p-0 bg-transparent flex flex-wrap justify-start gap-1 sm:gap-2 px-2 sm:px-4 py-2 overflow-x-auto">
              <TabsTrigger 
                value="profile"
                className="data-[state=active]:bg-gray-100 data-[state=active]:text-gray-900 data-[state=active]:shadow-none px-3 sm:px-4 py-2 rounded-md font-medium text-sm text-gray-600 transition-colors whitespace-nowrap"
              >
                Profile
              </TabsTrigger>
              <TabsTrigger 
                value="general"
                className="data-[state=active]:bg-gray-100 data-[state=active]:text-gray-900 data-[state=active]:shadow-none px-3 sm:px-4 py-2 rounded-md font-medium text-sm text-gray-600 transition-colors whitespace-nowrap"
              >
                General
              </TabsTrigger>
              <TabsTrigger 
                value="security"
                className="data-[state=active]:bg-gray-100 data-[state=active]:text-gray-900 data-[state=active]:shadow-none px-3 sm:px-4 py-2 rounded-md font-medium text-sm text-gray-600 transition-colors whitespace-nowrap"
              >
                Security
              </TabsTrigger>
              <TabsTrigger 
                value="notifications"
                className="data-[state=active]:bg-gray-100 data-[state=active]:text-gray-900 data-[state=active]:shadow-none px-3 sm:px-4 py-2 rounded-md font-medium text-sm text-gray-600 transition-colors whitespace-nowrap"
              >
                Notifications
              </TabsTrigger>
              <TabsTrigger 
                value="integrations"
                className="data-[state=active]:bg-gray-100 data-[state=active]:text-gray-900 data-[state=active]:shadow-none px-3 sm:px-4 py-2 rounded-md font-medium text-sm text-gray-600 transition-colors whitespace-nowrap"
              >
                Integrations
              </TabsTrigger>
              <TabsTrigger 
                value="advanced"
                className="data-[state=active]:bg-gray-100 data-[state=active]:text-gray-900 data-[state=active]:shadow-none px-3 sm:px-4 py-2 rounded-md font-medium text-sm text-gray-600 transition-colors whitespace-nowrap"
              >
                Advanced
              </TabsTrigger>
              <TabsTrigger 
                value="boosts"
                className="data-[state=active]:bg-gray-100 data-[state=active]:text-gray-900 data-[state=active]:shadow-none px-3 sm:px-4 py-2 rounded-md font-medium text-sm text-gray-600 transition-colors whitespace-nowrap"
              >
                Product Boosts
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="p-4 sm:p-6 lg:p-8">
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