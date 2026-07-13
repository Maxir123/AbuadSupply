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
  // Default social link icons based on platform
  const getSocialIcon = (platform) => {
    const platformLower = platform.toLowerCase();
    if (platformLower.includes('facebook')) return <Facebook className="w-4 h-4 text-blue-600" />;
    if (platformLower.includes('twitter')) return <Twitter className="w-4 h-4 text-blue-400" />;
    if (platformLower.includes('instagram')) return <Instagram className="w-4 h-4 text-pink-500" />;
    return <Globe className="w-4 h-4 text-gray-500" />;
  };

  return (
    <Card className="w-full overflow-hidden border-gray-100 shadow-lg rounded-2xl">
      <CardHeader className="bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-4">
        <CardTitle className="text-2xl font-bold text-white">Vendor Profile</CardTitle>
        <CardDescription className="text-blue-100">Detailed information about the vendor</CardDescription>
      </CardHeader>

      <CardContent className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <User className="w-5 h-5 text-blue-500" />
              Basic Information
            </h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <User className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <Label className="text-sm text-gray-500 font-normal">Name</Label>
                  <p className="text-gray-800 font-medium">{vendor?.name || 'N/A'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <Label className="text-sm text-gray-500 font-normal">Email</Label>
                  <p className="text-gray-800 font-medium">{vendor?.email || 'N/A'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <Label className="text-sm text-gray-500 font-normal">Phone</Label>
                  <p className="text-gray-800 font-medium">{vendor?.phone || 'N/A'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <Label className="text-sm text-gray-500 font-normal">Address</Label>
                  <p className="text-gray-800 font-medium">{vendor?.address || 'N/A'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Business Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <Store className="w-5 h-5 text-blue-500" />
              Business Information
            </h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <Store className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <Label className="text-sm text-gray-500 font-normal">Business Name</Label>
                  <p className="text-gray-800 font-medium">{vendor?.businessName || 'N/A'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Briefcase className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <Label className="text-sm text-gray-500 font-normal">Business Type</Label>
                  <p className="text-gray-800 font-medium">{vendor?.businessType || 'N/A'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Info className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <Label className="text-sm text-gray-500 font-normal">About</Label>
                  <p className="text-gray-800 font-medium">{vendor?.description || 'N/A'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Social Links */}
        {vendor?.socialLinks && vendor.socialLinks.length > 0 && (
          <div className="mt-8 pt-6 border-t border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2 mb-4">
              <LinkIcon className="w-5 h-5 text-blue-500" />
              Social Links
            </h3>
            <div className="flex flex-wrap gap-4">
              {vendor.socialLinks.map((link, index) => (
                <Button
                  key={index}
                  variant="outline"
                  className="flex items-center gap-2 bg-gray-50 hover:bg-gray-100"
                  asChild
                >
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {getSocialIcon(link.platform)}
                    <span className="text-gray-700 font-medium">{link.platform}</span>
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