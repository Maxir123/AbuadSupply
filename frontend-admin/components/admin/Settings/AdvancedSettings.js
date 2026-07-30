"use client";

import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSiteSettings, updateSiteSettings } from "@/redux/siteSettingsSlice";
import InlineAlert from "@/components/common/InlineAlert";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
  const [alert, setAlert] = useState(null);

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
      setAlert({ type: "success", message: "Advanced settings updated" });
      await dispatch(fetchSiteSettings());
    } else {
      setAlert({ type: "error", message: "Update failed" });
    }
  };

  return (
    <Card className="rounded-lg border border-gray-100 shadow-none">
      <CardHeader className="p-1.5 sm:p-2 md:p-3 lg:p-4">
        <CardTitle className="text-[10px] sm:text-sm md:text-base lg:text-lg font-bold">
          Advanced Site Settings
        </CardTitle>
        <CardDescription className="text-[8px] sm:text-xs md:text-sm text-gray-400">
          System-level behavior and maintenance options
        </CardDescription>
      </CardHeader>
      <CardContent className="p-1.5 sm:p-2 md:p-3 lg:p-4 pt-0 space-y-2 md:space-y-3 lg:space-y-4">
        <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />
        <Separator className="mb-2 md:mb-3 lg:mb-4" />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2 md:gap-3 lg:gap-4">
          {/* Switches */}
          <div className="flex items-center gap-1.5 sm:gap-2 md:gap-2.5">
            <Switch
              id="maintenanceMode"
              checked={advanced.maintenanceMode}
              onCheckedChange={(checked) => handleToggle("maintenanceMode", checked)}
              className="h-4 w-8 sm:h-5 sm:w-10 md:h-6 md:w-12 lg:h-7 lg:w-14"
            />
            <Label htmlFor="maintenanceMode" className="text-[8px] sm:text-xs md:text-sm cursor-pointer">
              Maintenance Mode
            </Label>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 md:gap-2.5">
            <Switch
              id="adminOnlyMode"
              checked={advanced.adminOnlyMode}
              onCheckedChange={(checked) => handleToggle("adminOnlyMode", checked)}
              className="h-4 w-8 sm:h-5 sm:w-10 md:h-6 md:w-12 lg:h-7 lg:w-14"
            />
            <Label htmlFor="adminOnlyMode" className="text-[8px] sm:text-xs md:text-sm cursor-pointer">
              Admin-Only Mode
            </Label>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 md:gap-2.5">
            <Switch
              id="enableErrorLogging"
              checked={advanced.enableErrorLogging}
              onCheckedChange={(checked) => handleToggle("enableErrorLogging", checked)}
              className="h-4 w-8 sm:h-5 sm:w-10 md:h-6 md:w-12 lg:h-7 lg:w-14"
            />
            <Label htmlFor="enableErrorLogging" className="text-[8px] sm:text-xs md:text-sm cursor-pointer">
              Error Logging
            </Label>
          </div>
        </div>

        {/* Maintenance End Time */}
        {advanced.maintenanceMode && (
          <div className="space-y-0.5 sm:space-y-1 md:space-y-1.5">
            <Label htmlFor="maintenanceEndTime" className="text-[8px] sm:text-xs md:text-sm font-medium">
              Maintenance End Time
            </Label>
            <Input
              id="maintenanceEndTime"
              name="maintenanceEndTime"
              type="datetime-local"
              value={advanced.maintenanceEndTime}
              onChange={handleChange}
              className="h-6 text-[8px] px-1.5 rounded sm:h-7 sm:text-xs sm:px-2 md:h-8 md:text-sm md:px-2.5"
            />
            <p className="text-[6px] sm:text-[7px] md:text-xs text-gray-400">Leave empty for indefinite.</p>
          </div>
        )}

        <Separator className="my-1.5 md:my-2 lg:my-3" />

        {/* Meta fields */}
        <div className="space-y-1.5 md:space-y-2 lg:space-y-3">
          <div className="space-y-0.5 sm:space-y-1">
            <Label htmlFor="defaultMetaTitle" className="text-[8px] sm:text-xs md:text-sm font-medium">
              Default Meta Title
            </Label>
            <Input
              id="defaultMetaTitle"
              name="defaultMetaTitle"
              value={advanced.defaultMetaTitle}
              placeholder="ShopQ - All You Need"
              onChange={handleChange}
              className="h-6 text-[8px] px-1.5 rounded sm:h-7 sm:text-xs sm:px-2 md:h-8 md:text-sm md:px-2.5"
            />
            <p className="text-[6px] sm:text-[7px] md:text-xs text-gray-400">Used when no custom meta title is provided</p>
          </div>
          <div className="space-y-0.5 sm:space-y-1">
            <Label htmlFor="defaultMetaDescription" className="text-[8px] sm:text-xs md:text-sm font-medium">
              Default Meta Description
            </Label>
            <Textarea
              id="defaultMetaDescription"
              name="defaultMetaDescription"
              value={advanced.defaultMetaDescription}
              placeholder="Your go-to multivendor marketplace..."
              onChange={handleChange}
              className="h-12 text-[8px] px-1.5 py-1 rounded resize-none sm:h-14 sm:text-xs sm:px-2 md:h-16 md:text-sm md:px-2.5 md:py-1.5"
            />
            <p className="text-[6px] sm:text-[7px] md:text-xs text-gray-400">Used when no custom meta description is provided</p>
          </div>
        </div>

        <div className="flex justify-end pt-1 md:pt-2">
          <Button
            onClick={handleSave}
            className="w-full sm:w-auto h-6 text-[8px] px-2 rounded sm:h-7 sm:text-xs sm:px-3 md:h-8 md:text-sm md:px-4"
          >
            Save
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default AdvancedSettings;