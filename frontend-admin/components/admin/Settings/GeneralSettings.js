import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchSiteSettings, updateSiteSettings } from "@/redux/siteSettingsSlice";
import { toast } from "react-toastify";
import Image from "next/image";
import { CloudUpload, Phone, Mail, Loader2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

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
    logo: null,
  });
  const [logoPreview, setLogoPreview] = useState("");
  const [saving, setSaving] = useState(false);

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
        vendorRegistration: siteSettings.vendorRegistration || {
          studentFee: 5000,
          externalFee: 15000,
          allowRegistration: true,
          commissionPercentage: 5,
        },
        logo: null,
      });
      if (siteSettings.logo?.url) {
        setLogoPreview(siteSettings.logo.url);
      }
    }
  }, [siteSettings]);

  useEffect(() => {
    if (successMessage) toast.success(successMessage);
    if (error) toast.error(error);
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

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Logo must be < 2MB");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Only JPEG, PNG, WEBP allowed");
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
      await dispatch(updateSiteSettings(settings)).unwrap();
      dispatch(fetchSiteSettings());
    } catch {} finally { setSaving(false); }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-40">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Card className="border-0 shadow-sm rounded-lg">
      <CardHeader className="p-1.5 pb-0">
        <CardTitle className="text-[10px] sm:text-sm font-bold">General Site Settings</CardTitle>
        <CardDescription className="text-[8px] sm:text-xs text-gray-400">
          Configure main info about your store
        </CardDescription>
      </CardHeader>

      <Separator className="mb-1.5" />

      <CardContent className="p-1.5 space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          <div className="space-y-0.5">
            <Label htmlFor="siteName" className="text-[8px] sm:text-xs">Site Name</Label>
            <Input
              id="siteName"
              name="siteName"
              value={settings.siteName}
              onChange={handleChange}
              placeholder="ShopQ"
              required
              className="h-6 text-[8px] px-1.5 rounded"
            />
          </div>
          <div className="space-y-0.5">
            <Label htmlFor="supportPhone" className="text-[8px] sm:text-xs">Support Phone</Label>
            <div className="relative">
              <Phone className="absolute left-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-gray-400" />
              <Input
                id="supportPhone"
                name="supportPhone"
                value={settings.supportPhone}
                onChange={handleChange}
                placeholder="+234 123 456 7890"
                className="pl-5 h-6 text-[8px] px-1.5 rounded"
              />
            </div>
          </div>

          <div className="space-y-0.5 sm:col-span-2">
            <Label htmlFor="siteDescription" className="text-[8px] sm:text-xs">Site Description</Label>
            <textarea
              id="siteDescription"
              name="siteDescription"
              value={settings.siteDescription}
              onChange={handleChange}
              rows={2}
              className="w-full rounded border border-input bg-transparent px-1.5 py-1 text-[8px] shadow-sm focus-visible:outline-none focus-visible:ring-1 resize-none"
              placeholder="Your go-to multivendor marketplace..."
            />
          </div>

          <div className="space-y-0.5">
            <Label htmlFor="contactEmail" className="text-[8px] sm:text-xs">Contact Email</Label>
            <div className="relative">
              <Mail className="absolute left-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-gray-400" />
              <Input
                id="contactEmail"
                name="contactEmail"
                type="email"
                value={settings.contactEmail}
                onChange={handleChange}
                placeholder="support@shopq.com"
                required
                className="pl-5 h-6 text-[8px] px-1.5 rounded"
              />
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-[9px] font-medium text-gray-700 mb-0.5">Vendor Registration Fees</h3>
          <div className="grid grid-cols-2 gap-1.5">
            <div className="space-y-0.5">
              <Label htmlFor="studentFee" className="text-[8px]">Student Fee (₦)</Label>
              <Input
                id="studentFee"
                name="studentFee"
                type="number"
                value={settings.vendorRegistration?.studentFee || ""}
                onChange={handleVendorChange}
                required
                className="h-6 text-[8px] px-1.5 rounded"
              />
            </div>
            <div className="space-y-0.5">
              <Label htmlFor="externalFee" className="text-[8px]">External Fee (₦)</Label>
              <Input
                id="externalFee"
                name="externalFee"
                type="number"
                value={settings.vendorRegistration?.externalFee || ""}
                onChange={handleVendorChange}
                required
                className="h-6 text-[8px] px-1.5 rounded"
              />
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-[9px] font-medium text-gray-700 mb-0.5">Site Logo</h3>
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-muted/30 rounded-lg border border-dashed">
            {logoPreview && (
              <div className="relative w-16 h-8 shrink-0">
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
            <Button variant="outline" size="sm" className="h-6 text-[8px] px-1.5" asChild>
              <label className="cursor-pointer flex items-center gap-0.5">
                <CloudUpload className="h-3 w-3" />
                Upload
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} className="hidden" />
              </label>
            </Button>
            <span className="text-[6px] text-gray-400">Max 2MB</span>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <Button
            onClick={handleUpdate}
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
      </CardContent>
    </Card>
  );
};

export default AdminGeneralSettings;