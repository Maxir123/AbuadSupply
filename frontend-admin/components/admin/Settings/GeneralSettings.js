import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSiteSettings, updateSiteSettings } from "@/redux/siteSettingsSlice";
import InlineAlert from "@/components/common/InlineAlert";
import Image from "next/image";
import { CloudUpload, Phone, Mail, Loader2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { koboToNaira, nairaToKobo } from "@/utils/format";

const AdminGeneralSettings = () => {
  const dispatch = useDispatch();
  const { siteSettings, isLoading, successMessage, error } = useSelector((state) => state.settings);
  const [settings, setSettings] = useState({
    siteName: "",
    siteDescription: "",
    contactEmail: "",
    supportPhone: "",
    vendorRegistration: {
      studentFee: 5000,
      externalFee: 15000,
      allowRegistration: true,
      commissionPercentage: 5,
    },
    deliveryFees: {
      standardDeliveryFee: 3500,
      freeShippingThreshold: 50000,
      platformFeeKobo: 200,
    },
    logo: null,
  });
  const [logoPreview, setLogoPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    dispatch(fetchSiteSettings());
  }, [dispatch]);

  useEffect(() => {
    if (siteSettings) {
      setSettings({
        siteName: siteSettings.siteName || "",
        siteDescription: siteSettings.siteDescription || "",
        contactEmail: siteSettings.contactEmail || "",
        supportPhone: siteSettings.supportPhone || "",
        vendorRegistration: siteSettings.vendorRegistration
          ? {
              ...siteSettings.vendorRegistration,
              studentFee: koboToNaira(siteSettings.vendorRegistration.studentFee ?? 500000),
              externalFee: koboToNaira(siteSettings.vendorRegistration.externalFee ?? 1500000),
            }
          : {
              studentFee: 5000,
              externalFee: 15000,
              allowRegistration: true,
              commissionPercentage: 5,
            },
        deliveryFees: {
          standardDeliveryFee: koboToNaira(siteSettings.deliveryFees?.standardDeliveryFee ?? 350000),
          freeShippingThreshold: koboToNaira(siteSettings.deliveryFees?.freeShippingThreshold ?? 5000000),
          platformFeeKobo: koboToNaira(siteSettings.deliveryFees?.platformFeeKobo ?? 20000),
        },
        logo: null,
      });
      if (siteSettings.logo?.url) {
        setLogoPreview(siteSettings.logo.url);
      }
    }
  }, [siteSettings]);

  useEffect(() => {
    if (successMessage) setAlert({ type: "success", message: successMessage });
    if (error) setAlert({ type: "error", message: error });
  }, [successMessage, error]);

  const handleChange = (e) => {
    setSettings({ ...settings, [e.target.name]: e.target.value });
  };

  const handleVendorChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSettings((prev) => ({
      ...prev,
      vendorRegistration: {
        ...prev.vendorRegistration,
        [name]: type === "checkbox" ? checked : Number(value),
      },
    }));
  };

  const handleDeliveryChange = (e) => {
    const { name, value } = e.target;
    setSettings((prev) => ({
      ...prev,
      deliveryFees: {
        ...prev.deliveryFees,
        [name]: Number(value),
      },
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setAlert({ type: "error", message: "Logo must be < 2MB" });
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setAlert({ type: "error", message: "Only JPEG, PNG, WEBP allowed" });
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => setLogoPreview(reader.result);
    reader.readAsDataURL(file);
    setSettings((prev) => ({ ...prev, logo: file }));
  };

  const handleUpdate = async () => {
    setSaving(true);
    try {
      const payload = {
        ...settings,
        vendorRegistration: {
          ...settings.vendorRegistration,
          studentFee: nairaToKobo(settings.vendorRegistration?.studentFee || 0),
          externalFee: nairaToKobo(settings.vendorRegistration?.externalFee || 0),
        },
        deliveryFees: {
          standardDeliveryFee: nairaToKobo(settings.deliveryFees?.standardDeliveryFee || 0),
          freeShippingThreshold: nairaToKobo(settings.deliveryFees?.freeShippingThreshold || 0),
          platformFeeKobo: nairaToKobo(settings.deliveryFees?.platformFeeKobo || 0),
        },
      };
      await dispatch(updateSiteSettings(payload)).unwrap();
      dispatch(fetchSiteSettings());
    } catch {} finally { setSaving(false); }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-40">
        <Loader2 className="h-5 w-5 sm:h-6 sm:w-6 md:h-8 md:w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Card className="border-0 shadow-sm rounded-lg">
      <CardHeader className="p-1.5 sm:p-2 md:p-3 lg:p-4 pb-0">
        <CardTitle className="text-[10px] sm:text-sm md:text-base lg:text-lg font-bold">
          General Site Settings
        </CardTitle>
        <CardDescription className="text-[8px] sm:text-xs md:text-sm text-gray-400">
          Configure main info about your store
        </CardDescription>
      </CardHeader>

      <Separator className="mb-1.5 sm:mb-2 md:mb-3 lg:mb-4" />

      <CardContent className="p-1.5 sm:p-2 md:p-3 lg:p-4 space-y-2 sm:space-y-3 md:space-y-4">
        <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2 md:gap-3 lg:gap-4">
          <div className="space-y-0.5 sm:space-y-1">
            <Label htmlFor="siteName" className="text-[8px] sm:text-xs md:text-sm">Site Name</Label>
            <Input
              id="siteName"
              name="siteName"
              value={settings.siteName}
              onChange={handleChange}
              placeholder="ShopQ"
              required
              className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded"
            />
          </div>
          <div className="space-y-0.5 sm:space-y-1">
            <Label htmlFor="supportPhone" className="text-[8px] sm:text-xs md:text-sm">Support Phone</Label>
            <div className="relative">
              <Phone className="absolute left-1.5 top-1/2 -translate-y-1/2 h-3 w-3 sm:h-3.5 sm:w-3.5 md:h-4 md:w-4 text-gray-400" />
              <Input
                id="supportPhone"
                name="supportPhone"
                value={settings.supportPhone}
                onChange={handleChange}
                placeholder="+234 123 456 7890"
                className="pl-5 sm:pl-6 md:pl-7 h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded"
              />
            </div>
          </div>

          <div className="space-y-0.5 sm:space-y-1 sm:col-span-2">
            <Label htmlFor="siteDescription" className="text-[8px] sm:text-xs md:text-sm">Site Description</Label>
            <textarea
              id="siteDescription"
              name="siteDescription"
              value={settings.siteDescription}
              onChange={handleChange}
              rows={2}
              className="w-full rounded border border-input bg-transparent px-1.5 sm:px-2 py-1 sm:py-1.5 text-[8px] sm:text-xs md:text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 resize-none"
              placeholder="Your go-to multivendor marketplace..."
            />
          </div>

          <div className="space-y-0.5 sm:space-y-1">
            <Label htmlFor="contactEmail" className="text-[8px] sm:text-xs md:text-sm">Contact Email</Label>
            <div className="relative">
              <Mail className="absolute left-1.5 top-1/2 -translate-y-1/2 h-3 w-3 sm:h-3.5 sm:w-3.5 md:h-4 md:w-4 text-gray-400" />
              <Input
                id="contactEmail"
                name="contactEmail"
                type="email"
                value={settings.contactEmail}
                onChange={handleChange}
                placeholder="support@shopq.com"
                required
                className="pl-5 sm:pl-6 md:pl-7 h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded"
              />
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-[9px] sm:text-xs md:text-sm font-medium text-gray-700 mb-0.5 sm:mb-1 md:mb-1.5">
            Vendor Registration Fees
          </h3>
          <div className="grid grid-cols-2 gap-1.5 sm:gap-2 md:gap-3">
            <div className="space-y-0.5 sm:space-y-1">
              <Label htmlFor="studentFee" className="text-[8px] sm:text-xs md:text-sm">Standard Seller Fee (₦)</Label>
              <Input
                id="studentFee"
                name="studentFee"
                type="number"
                value={settings.vendorRegistration?.studentFee || ""}
                onChange={handleVendorChange}
                required
                className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded"
              />
            </div>
            <div className="space-y-0.5 sm:space-y-1">
              <Label htmlFor="externalFee" className="text-[8px] sm:text-xs md:text-sm">Business Seller Fee (₦)</Label>
              <Input
                id="externalFee"
                name="externalFee"
                type="number"
                value={settings.vendorRegistration?.externalFee || ""}
                onChange={handleVendorChange}
                required
                className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded"
              />
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-[9px] sm:text-xs md:text-sm font-medium text-gray-700 mb-0.5 sm:mb-1 md:mb-1.5">
            Delivery &amp; Checkout Fees
          </h3>
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2 md:gap-3">
            <div className="space-y-0.5 sm:space-y-1">
              <Label htmlFor="standardDeliveryFee" className="text-[8px] sm:text-xs md:text-sm">Delivery Fee (₦)</Label>
              <Input
                id="standardDeliveryFee"
                name="standardDeliveryFee"
                type="number"
                value={settings.deliveryFees?.standardDeliveryFee ?? ""}
                onChange={handleDeliveryChange}
                className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded"
              />
            </div>
            <div className="space-y-0.5 sm:space-y-1">
              <Label htmlFor="freeShippingThreshold" className="text-[8px] sm:text-xs md:text-sm">Free Delivery Over (₦)</Label>
              <Input
                id="freeShippingThreshold"
                name="freeShippingThreshold"
                type="number"
                value={settings.deliveryFees?.freeShippingThreshold ?? ""}
                onChange={handleDeliveryChange}
                className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded"
              />
            </div>
            <div className="space-y-0.5 sm:space-y-1">
              <Label htmlFor="platformFeeKobo" className="text-[8px] sm:text-xs md:text-sm">Service Fee (₦)</Label>
              <Input
                id="platformFeeKobo"
                name="platformFeeKobo"
                type="number"
                value={settings.deliveryFees?.platformFeeKobo ?? ""}
                onChange={handleDeliveryChange}
                className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 rounded"
              />
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-[9px] sm:text-xs md:text-sm font-medium text-gray-700 mb-0.5 sm:mb-1 md:mb-1.5">
            Site Logo
          </h3>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 p-1 sm:p-1.5 md:p-2 bg-muted/30 rounded-lg border border-dashed">
            {logoPreview && (
              <div className="relative w-16 h-8 sm:w-20 sm:h-10 md:w-24 md:h-12 shrink-0">
                <Image
                  src={logoPreview}
                  alt="Logo"
                  fill
                  sizes="64px"
                  style={{ objectFit: "contain" }}
                  unoptimized
                />
              </div>
            )}
            <Button
              variant="outline"
              size="sm"
              className="h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-1.5 sm:px-2 md:px-3"
              asChild
            >
              <label className="cursor-pointer flex items-center gap-0.5 sm:gap-1">
                <CloudUpload className="h-3 w-3 sm:h-3.5 sm:w-3.5 md:h-4 md:w-4" />
                Upload
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </Button>
            <span className="text-[6px] sm:text-[7px] md:text-xs text-gray-400">Max 2MB</span>
          </div>
        </div>

        <div className="flex justify-end pt-1 sm:pt-1.5 md:pt-2">
          <Button
            onClick={handleUpdate}
            disabled={saving}
            className="w-full sm:w-auto h-6 sm:h-7 md:h-8 text-[8px] sm:text-xs md:text-sm px-2 sm:px-3 md:px-4 rounded"
          >
            {saving ? (
              <>
                <Loader2 className="mr-0.5 sm:mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5 md:h-4 md:w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save"
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default AdminGeneralSettings;