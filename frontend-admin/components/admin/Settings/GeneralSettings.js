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

    // Validate file size (max 2MB) and type
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Logo file must be less than 2MB");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Only JPEG, PNG, and WEBP images are allowed");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setLogoPreview(reader.result);
    };
    reader.readAsDataURL(file);

    setSettings((prev) => ({ ...prev, logo: file }));
  };

  const handleUpdate = async () => {
    setSaving(true);
    try {
      await dispatch(updateSiteSettings(settings)).unwrap();
      // Optional: reload settings after update
      dispatch(fetchSiteSettings());
    } catch (err) {
      // error already handled by slice (toast)
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[300px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Card className="border-0 shadow-sm rounded-xl">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl font-bold">General Site Settings</CardTitle>
        <CardDescription>
          Configure the main information about your online store
        </CardDescription>
      </CardHeader>

      <Separator className="mb-6" />

      <CardContent className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="siteName">Site Name</Label>
            <Input
              id="siteName"
              name="siteName"
              value={settings.siteName}
              onChange={handleChange}
              placeholder="ShopQ"
              required
            />
            <p className="text-xs text-muted-foreground">
              This will appear in the browser title and header
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="supportPhone">Support Phone</Label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="supportPhone"
                name="supportPhone"
                value={settings.supportPhone}
                onChange={handleChange}
                placeholder="+234 123 456 7890"
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="siteDescription">Site Description</Label>
            <textarea
              id="siteDescription"
              name="siteDescription"
              value={settings.siteDescription}
              onChange={handleChange}
              rows={3}
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Your go-to multivendor marketplace for everything from fashion to electronics."
            />
            <p className="text-xs text-muted-foreground">
              Used in meta descriptions and site-wide SEO
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="contactEmail">Contact Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="contactEmail"
                name="contactEmail"
                type="email"
                value={settings.contactEmail}
                onChange={handleChange}
                placeholder="support@shopq.com"
                required
                className="pl-9"
              />
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-medium mb-4">Vendor Registration Settings</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="studentFee">Student Vendor Fee (₦)</Label>
              <Input
                id="studentFee"
                name="studentFee"
                type="number"
                value={settings.vendorRegistration?.studentFee || ""}
                onChange={handleVendorChange}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="externalFee">External Vendor Fee (₦)</Label>
              <Input
                id="externalFee"
                name="externalFee"
                type="number"
                value={settings.vendorRegistration?.externalFee || ""}
                onChange={handleVendorChange}
                required
              />
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-medium mb-4">Site Logo</h3>
          <div className="flex flex-col sm:flex-row items-center gap-6 p-4 bg-muted/30 rounded-lg border border-dashed">
            {logoPreview && (
              <div className="relative w-[120px] h-[60px]">
                <Image
                  src={logoPreview}
                  alt="Site Logo Preview"
                  fill
                  sizes="120px"
                  style={{ objectFit: "contain" }}
                  unoptimized
                  priority
                />
              </div>
            )}
            <div className="flex-1">
              <Button
                variant="outline"
                className="w-full sm:w-auto flex items-center gap-2"
                asChild
              >
                <label className="cursor-pointer">
                  <CloudUpload className="h-4 w-4" />
                  Upload Logo
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </Button>
              <p className="text-xs text-muted-foreground mt-2">
                Recommended size: 200x80px. Max 2MB. JPEG, PNG, WEBP.
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <Button
            onClick={handleUpdate}
            disabled={saving}
            className="w-full sm:w-auto"
          >
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Settings"
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default AdminGeneralSettings;