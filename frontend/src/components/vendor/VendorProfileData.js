import React from 'react';
import {
  User, Mail, Phone, MapPin,
  Store, Briefcase, Info, Link as LinkIcon,
  Facebook, Twitter, Instagram, Globe
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

const VendorProfileData = ({ vendor }) => {
  const getSocialIcon = (platform) => {
    const p = platform.toLowerCase();
    if (p.includes('facebook')) return <Facebook className="w-3 h-3 text-blue-600" />;
    if (p.includes('twitter')) return <Twitter className="w-3 h-3 text-blue-400" />;
    if (p.includes('instagram')) return <Instagram className="w-3 h-3 text-pink-500" />;
    return <Globe className="w-3 h-3 text-gray-400" />;
  };

  return (
    <Card className="w-full border border-gray-100 shadow-sm rounded-lg overflow-hidden">
      {/* ── Header – ultra compact ── */}
      <CardHeader className="bg-gradient-to-r from-blue-500 to-indigo-600 px-2 py-1.5">
        <CardTitle className="text-[10px] font-bold text-white">Vendor Profile</CardTitle>
        <CardDescription className="text-[8px] text-blue-100">Detailed vendor info</CardDescription>
      </CardHeader>

      {/* ── Body – dense ── */}
      <CardContent className="p-1.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {/* Basic Information */}
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-[8px] font-semibold text-gray-500 uppercase tracking-wider">
              <User className="w-3 h-3 text-blue-400" /> Basic
            </div>
            <div className="space-y-0.5">
              {[
                { icon: User, label: 'Name', value: vendor?.name },
                { icon: Mail, label: 'Email', value: vendor?.email },
                { icon: Phone, label: 'Phone', value: vendor?.phone },
                { icon: MapPin, label: 'Address', value: vendor?.address },
              ].map((field) => (
                <div key={field.label} className="flex items-start gap-1">
                  <field.icon className="w-2.5 h-2.5 text-gray-300 mt-0.5" />
                  <div>
                    <Label className="text-[6px] text-gray-400 font-normal">{field.label}</Label>
                    <p className="text-[8px] text-gray-700 font-medium truncate max-w-[120px] sm:max-w-none">
                      {field.value || 'N/A'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Business Information */}
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-[8px] font-semibold text-gray-500 uppercase tracking-wider">
              <Store className="w-3 h-3 text-blue-400" /> Business
            </div>
            <div className="space-y-0.5">
              {[
                { icon: Store, label: 'Business Name', value: vendor?.businessName },
                { icon: Briefcase, label: 'Business Type', value: vendor?.businessType },
                { icon: Info, label: 'About', value: vendor?.description },
              ].map((field) => (
                <div key={field.label} className="flex items-start gap-1">
                  <field.icon className="w-2.5 h-2.5 text-gray-300 mt-0.5" />
                  <div>
                    <Label className="text-[6px] text-gray-400 font-normal">{field.label}</Label>
                    <p className="text-[8px] text-gray-700 font-medium truncate max-w-[120px] sm:max-w-none">
                      {field.value || 'N/A'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Social Links ── */}
        {vendor?.socialLinks?.length > 0 && (
          <div className="mt-1.5 pt-1.5 border-t border-gray-100">
            <div className="flex items-center gap-1 text-[8px] font-semibold text-gray-500 uppercase tracking-wider mb-1">
              <LinkIcon className="w-3 h-3 text-blue-400" /> Social
            </div>
            <div className="flex flex-wrap gap-1">
              {vendor.socialLinks.map((link, i) => (
                <Button
                  key={i}
                  variant="outline"
                  size="sm"
                  className="h-5 px-1.5 text-[7px] gap-0.5 bg-gray-50 hover:bg-gray-100 border-gray-200 rounded"
                  asChild
                >
                  <a href={link.url} target="_blank" rel="noopener noreferrer">
                    {getSocialIcon(link.platform)}
                    <span className="text-gray-600 font-medium">{link.platform}</span>
                  </a>
                </Button>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default VendorProfileData;