"use client";

import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSiteSettings, updateSiteSettings } from "@/redux/siteSettingsSlice";
import { toast } from "react-toastify";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const AdvancedSettings = () => {
  const dispatch = useDispatch();
  const { siteSettings } = useSelector((state) => state.settings);

  const [advanced, setAdvanced] = useState({
    maintenanceMode: false,
    defaultMetaTitle: "",
    defaultMetaDescription: "",
    enableErrorLogging: true,
    adminOnlyMode: false,
    maintenanceEndTime: "",
  });

  useEffect(() => {
    dispatch(fetchSiteSettings());
  }, [dispatch]);

  useEffect(() => {
    if (siteSettings?.advanced) {
      const adv = siteSettings.advanced;
      setAdvanced({
        maintenanceMode: adv.maintenanceMode === true || adv.maintenanceMode === "true",
        adminOnlyMode: adv.adminOnlyMode === true || adv.adminOnlyMode === "true",
        enableErrorLogging: adv.enableErrorLogging === true || adv.enableErrorLogging === "true",
        defaultMetaTitle: adv.defaultMetaTitle || "",
        defaultMetaDescription: adv.defaultMetaDescription || "",
        maintenanceEndTime: adv.maintenanceEndTime
          ? new Date(adv.maintenanceEndTime).toISOString().slice(0, 16)
          : "",
      });
    }
  }, [siteSettings]);

  const handleToggle = (key, checked) => {
    setAdvanced({ ...advanced, [key]: checked });
  };

  const handleChange = (e) => {
    setAdvanced({ ...advanced, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    const result = await dispatch(updateSiteSettings({ advanced }));
    if (result.type === "settings/updateSiteSettings/fulfilled") {
      toast.success("Advanced settings updated");
      await dispatch(fetchSiteSettings());
    } else {
      toast.error("Update failed");
    }
  };

  return (
    <Card className="rounded-xl border border-gray-100 shadow-none">
      <CardHeader className="p-4 sm:p-6">
        <CardTitle className="text-xl font-bold">Advanced Site Settings</CardTitle>
        <CardDescription className="text-sm text-gray-500">
          Configure system‑level behavior and maintenance options
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 sm:p-6 pt-0">
        <Separator className="mb-6" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Switches */}
          <div className="flex items-center space-x-2">
            <Switch
              id="maintenanceMode"
              checked={advanced.maintenanceMode}
              onCheckedChange={(checked) => handleToggle("maintenanceMode", checked)}
            />
            <Label htmlFor="maintenanceMode">Maintenance Mode</Label>
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="adminOnlyMode"
              checked={advanced.adminOnlyMode}
              onCheckedChange={(checked) => handleToggle("adminOnlyMode", checked)}
            />
            <Label htmlFor="adminOnlyMode">Admin-Only Mode</Label>
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="enableErrorLogging"
              checked={advanced.enableErrorLogging}
              onCheckedChange={(checked) => handleToggle("enableErrorLogging", checked)}
            />
            <Label htmlFor="enableErrorLogging">Enable Error Logging</Label>
          </div>
        </div>

        {/* Maintenance End Date (only when maintenance is ON) */}
        {advanced.maintenanceMode && (
          <div className="mt-6 mb-6">
            <Label htmlFor="maintenanceEndTime" className="mb-2 block">Maintenance End Time</Label>
            <Input
              id="maintenanceEndTime"
              name="maintenanceEndTime"
              type="datetime-local"
              value={advanced.maintenanceEndTime}
              onChange={handleChange}
              className="w-full"
            />
            <p className="text-xs text-gray-500 mt-1">Set when the maintenance should end. Leave empty for indefinite.</p>
          </div>
        )}

        <Separator className="my-6" />

        {/* Meta fields */}
        <div className="grid grid-cols-1 gap-4">
          <div>
            <Label htmlFor="defaultMetaTitle" className="mb-2 block">Default Meta Title</Label>
            <Input
              id="defaultMetaTitle"
              name="defaultMetaTitle"
              value={advanced.defaultMetaTitle}
              placeholder="ShopQ - All You Need"
              onChange={handleChange}
              className="w-full"
            />
            <p className="text-xs text-gray-500 mt-1">Used when no custom meta title is provided</p>
          </div>
          <div>
            <Label htmlFor="defaultMetaDescription" className="mb-2 block">Default Meta Description</Label>
            <Textarea
              id="defaultMetaDescription"
              name="defaultMetaDescription"
              value={advanced.defaultMetaDescription}
              placeholder="Your go-to multivendor marketplace for everything from fashion to electronics."
              onChange={handleChange}
              className="w-full min-h-[100px]"
            />
            <p className="text-xs text-gray-500 mt-1">Used when no custom meta description is provided</p>
          </div>
        </div>

        <div className="mt-8 flex justify-end">
          <Button onClick={handleSave} className="w-full sm:w-auto">
            Save Advanced Settings
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default AdvancedSettings;