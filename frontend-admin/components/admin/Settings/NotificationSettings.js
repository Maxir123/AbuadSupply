import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSiteSettings, updateSiteSettings } from "@/redux/siteSettingsSlice";
import { toast } from "react-toastify";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

const notificationConfig = {
  newUserRegistered: { label: "New User Registration", description: "Get notified when a new customer signs up" },
  newVendorRegistered: { label: "New Vendor Registration", description: "Get notified when a new vendor joins" },
  newOrderPlaced: { label: "New Order Placed", description: "Receive alerts for every new order" },
  refundRequested: { label: "Refund Requested", description: "Notify when a customer requests a refund" },
  productReviewSubmitted: { label: "Product Review Submitted", description: "Get notified when a product receives a new review" },
};

const NotificationsSettings = () => {
  const dispatch = useDispatch();
  const { siteSettings, isLoading, successMessage, error } = useSelector((state) => state.settings);
  const [notifications, setNotifications] = useState({
    newUserRegistered: true,
    newVendorRegistered: true,
    newOrderPlaced: true,
    refundRequested: true,
    productReviewSubmitted: true,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dispatch(fetchSiteSettings());
  }, [dispatch]);

  useEffect(() => {
    if (siteSettings?.notifications) {
      setNotifications(siteSettings.notifications);
    }
  }, [siteSettings]);

  const handleToggle = (field) => {
    setNotifications((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const result = await dispatch(updateSiteSettings({ notifications }));
      toast[result.type.includes("fulfilled") ? "success" : "error"](
        result.type.includes("fulfilled") ? "Notification settings updated" : result.payload || "Update failed"
      );
    } catch {
      toast.error("An error occurred");
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-40">
        <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="p-1 sm:p-1.5 rounded-lg border border-gray-100 bg-white shadow-sm">
      <h2 className="text-[9px] sm:text-xs font-bold text-gray-800">Notification Preferences</h2>
      <p className="text-[7px] sm:text-[8px] text-gray-400 mb-1">
        Choose which events you want to be notified about
      </p>

      <hr className="mb-1.5 border-gray-100" />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
        {Object.entries(notifications).map(([key, value]) => {
          const config = notificationConfig[key] || {
            label: key.replace(/([A-Z])/g, " $1").replace(/^./, (str) => str.toUpperCase()),
            description: "",
          };
          return (
            <div
              key={key}
              className="p-1.5 rounded bg-gray-50/80 hover:bg-gray-100 transition flex items-start gap-1.5"
            >
              <Switch
                checked={value}
                onCheckedChange={() => handleToggle(key)}
                id={`switch-${key}`}
                className="h-4 w-8 shrink-0 mt-0.5"
              />
              <div className="flex-1 min-w-0">
                <label
                  htmlFor={`switch-${key}`}
                  className="text-[8px] sm:text-[9px] font-medium text-gray-800 cursor-pointer block leading-tight"
                >
                  {config.label}
                </label>
                {config.description && (
                  <p className="text-[6px] sm:text-[7px] text-gray-400 mt-0.5 leading-tight">
                    {config.description}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end pt-1.5">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="w-full sm:w-auto h-6 text-[8px] px-2 rounded"
        >
          {saving ? (
            <>
              <Loader2 className="mr-0.5 h-3 w-3 animate-spin" />
              Saving...
            </>
          ) : (
            "Save"
          )}
        </Button>
      </div>
    </div>
  );
};

export default NotificationsSettings;