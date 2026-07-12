import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSiteSettings, updateSiteSettings } from "@/redux/siteSettingsSlice";
import { toast } from "react-toastify";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

// Helper to format label and add descriptions
const notificationConfig = {
  newUserRegistered: {
    label: "New User Registration",
    description: "Get notified when a new customer signs up",
  },
  newVendorRegistered: {
    label: "New Vendor Registration",
    description: "Get notified when a new vendor joins the platform",
  },
  newOrderPlaced: {
    label: "New Order Placed",
    description: "Receive alerts for every new order",
  },
  refundRequested: {
    label: "Refund Requested",
    description: "Notify when a customer requests a refund",
  },
  productReviewSubmitted: {
    label: "Product Review Submitted",
    description: "Get notified when a product receives a new review",
  },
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
      if (result.type.includes("fulfilled")) {
        toast.success("Notification settings updated");
      } else {
        toast.error(result.payload || "Update failed");
      }
    } catch (err) {
      toast.error("An error occurred");
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[300px]">
        <Loader2 className="w-8 h-8 animate-spin text-gray-500" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 rounded-xl border border-gray-100 bg-white shadow-sm">
      <h2 className="text-xl font-bold mb-1">Notification Preferences</h2>
      <p className="text-sm text-gray-500 mb-6">
        Choose which events you want to be notified about
      </p>

      <hr className="mb-6 border-gray-100" />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {Object.entries(notifications).map(([key, value]) => {
          const config = notificationConfig[key] || {
            label: key.replace(/([A-Z])/g, " $1").replace(/^./, (str) => str.toUpperCase()),
            description: "",
          };
          return (
            <div
              key={key}
              className="p-4 rounded-lg bg-gray-50 transition-all duration-200 hover:bg-gray-100 flex items-start space-x-4"
            >
              <Switch
                checked={value}
                onCheckedChange={() => handleToggle(key)}
                id={`switch-${key}`}
                className="mt-1"
              />
              <div className="flex-1">
                <label
                  htmlFor={`switch-${key}`}
                  className="text-base font-medium text-gray-900 cursor-pointer block"
                >
                  {config.label}
                </label>
                {config.description && (
                  <p className="text-xs text-gray-500 mt-0.5">
                    {config.description}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 flex justify-end">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="w-full sm:w-auto"
        >
          {saving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Preferences"
          )}
        </Button>
      </div>
    </div>
  );
};

export default NotificationsSettings;