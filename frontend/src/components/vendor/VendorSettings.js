/* eslint-disable @next/next/no-img-element */
// Third-party library imports
import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { Camera, Store, Save, Loader2, AlertCircle } from 'lucide-react';

// Local imports (Redux slice and component)
import { updateVendorAvatar, updateVendorInformation, updateVendorBanner } from '@/redux/slices/vendorSlice';
import Loader from './layout/Loader';
import ClientOnly from '../common/ClientOnly';

// Shadcn UI components
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const VendorSettings = () => {
  const { vendorInfo, isLoading } = useSelector((state) => state.vendors);
  const [avatar, setAvatar] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [email, setEmail] = useState('');
  const [banner, setBanner] = useState('');
  const [storeNameColor, setStoreNameColor] = useState('#111827');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [bannerUploading, setBannerUploading] = useState(false);
  
  const [avatarFile, setAvatarFile] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);
  const dispatch = useDispatch();

  useEffect(() => {
    if (vendorInfo) {
      setAvatar(vendorInfo.avatar?.url || '');
      setName(vendorInfo.name || '');
      setDescription(vendorInfo.description || '');
      setAddress(vendorInfo.address || '');
      setPhoneNumber(vendorInfo.phoneNumber || '');
      setZipCode(vendorInfo.zipCode || '');
      setEmail(vendorInfo.email || '');
      setBanner(vendorInfo.banner?.url || '');
      setStoreNameColor(vendorInfo.storeNameColor || '#111827');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vendorInfo?._id]);

  const updateVendorHandler = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (avatarFile) {
        setAvatarUploading(true);
        await dispatch(updateVendorAvatar({ id: vendorInfo._id, avatar: avatarFile })).unwrap();
        setAvatarFile(null);
        setAvatarUploading(false);
      }
      if (bannerFile) {
        setBannerUploading(true);
        await dispatch(updateVendorBanner({ id: vendorInfo._id, banner: bannerFile })).unwrap();
        setBannerFile(null);
        setBannerUploading(false);
      }

      const result = await dispatch(
        updateVendorInformation({
          name,
          description,
          address,
          phoneNumber,
          zipCode,
          email,
          storeNameColor,
          id: vendorInfo?._id,
        })
      );
      if (result.type === 'vendor/updateVendorInformation/fulfilled') {
        toast.success('Vendor information updated successfully!');
      } else {
        throw new Error(result.payload || 'Error updating vendor information');
      }
    } catch (error) {
      toast.error(error.message || 'Something went wrong.');
    } finally {
      setIsSubmitting(false);
      setAvatarUploading(false);
      setBannerUploading(false);
    }
  };

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = () => setAvatar(reader.result);
    reader.readAsDataURL(file);
  };

  const handleBannerImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setBannerFile(file);
    const reader = new FileReader();
    reader.onload = () => setBanner(reader.result);
    reader.readAsDataURL(file);
  };

  const avatarSrc = avatar || '/images/store-backup.png';
  const bannerSrc = banner || '/images/bg-banner.png';

  if (isLoading) {
    return <Loader />;
  }

  return (
    <ClientOnly>
      <div className="min-h-screen bg-gray-50 p-0.5 sm:p-3 md:p-4 lg:p-6">
        <Card className="max-w-4xl mx-auto shadow-sm border-0 rounded-lg sm:rounded-xl">
          {/* ── Header ── */}
          <CardHeader className="bg-primary text-primary-foreground rounded-t-lg sm:rounded-t-xl p-2 sm:p-3 md:p-4 lg:p-5">
            <CardTitle className="text-[10px] sm:text-sm md:text-lg lg:text-xl font-bold">Vendor Settings</CardTitle>
            <CardDescription className="text-[8px] sm:text-xs md:text-sm text-primary-foreground/80">
              Manage your store profile and bank details
            </CardDescription>
          </CardHeader>
          <CardContent className="p-1.5 sm:p-3 md:p-4 lg:p-5">
            <Tabs defaultValue="store" className="w-full">
              <TabsList className="grid w-full grid-cols-2 max-w-[300px] sm:max-w-[400px] h-7 sm:h-8 md:h-9 lg:h-10 mb-2 sm:mb-3 md:mb-4">
                <TabsTrigger value="store" className="text-[8px] sm:text-xs md:text-sm">Store</TabsTrigger>
                <TabsTrigger value="bank" className="text-[8px] sm:text-xs md:text-sm">Bank</TabsTrigger>
              </TabsList>

              <TabsContent value="store" className="space-y-1.5 sm:space-y-3 md:space-y-4 lg:space-y-5">
                {/* Banner & Avatar Wrapper */}
                <div className="relative mb-8 sm:mb-12 md:mb-16">
                  {/* Banner */}
                  <div className="relative h-24 sm:h-32 md:h-40 lg:h-48 w-full rounded-lg sm:rounded-xl overflow-hidden bg-gray-200">
                    <img src={bannerSrc} alt="Store Banner" className="w-full h-full object-cover" />
                    <label className="absolute top-2 right-2 bg-white/90 p-1.5 sm:p-2 rounded-full shadow cursor-pointer hover:bg-white transition-colors z-10">
                      <input className="text-base" type="file" hidden accept="image/*" onChange={handleBannerImage} disabled={bannerUploading} />
                      {bannerUploading ? (
                        <Loader2 className="w-5 md:w-4 h-5 md:h-4 sm:w-5 sm:h-5 text-gray-500 animate-spin" />
                      ) : (
                        <Camera className="w-5 md:w-4 h-5 md:h-4 sm:w-5 sm:h-5 text-gray-700" />
                      )}
                    </label>
                  </div>

                  {/* Avatar */}
                  <div className="absolute -bottom-6 sm:-bottom-8 md:-bottom-10 left-1/2 transform -translate-x-1/2 flex justify-center">
                    <div className="relative">
                    <Avatar className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 lg:w-28 lg:h-28 border-2 border-primary">
                      <AvatarImage src={avatarSrc} alt="Store Avatar" className="object-cover" />
                      <AvatarFallback className="bg-gray-100">
                        <Store className="w-6 h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 lg:w-12 lg:h-12 text-gray-400" />
                      </AvatarFallback>
                    </Avatar>
                    <label className="absolute bottom-0 right-0 bg-white p-1 sm:p-1.5 md:p-2 rounded-full shadow cursor-pointer hover:bg-gray-50 transition-colors">
                      <input className="text-base" type="file" hidden accept="image/*" onChange={handleImage} disabled={avatarUploading} />
                      {avatarUploading ? (
                        <Loader2 className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 lg:w-6 lg:h-6 animate-spin text-gray-500" />
                      ) : (
                        <Camera className="w-5 md:w-4 md:w-3.5 h-5 md:h-4 md:h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 lg:w-6 lg:h-6 text-green-500" />
                      )}
                    </label>
                  </div>
                </div>
                </div>

                <form onSubmit={updateVendorHandler} className="space-y-1.5 sm:space-y-3 md:space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-3 md:gap-4">
                    <div className="space-y-0.5 sm:space-y-1">
                      <Label htmlFor="name" className="text-[7px] sm:text-xs md:text-sm font-medium">Store Name *</Label>
                      <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required className="h-6 sm:h-8 md:h-9 lg:h-10 text-[8px] sm:text-xs md:text-sm px-2 md:px-1.5 sm:px-2 md:px-3 rounded sm:rounded-lg" />
                    </div>
                    <div className="space-y-0.5 sm:space-y-1">
                      <Label htmlFor="address" className="text-[7px] sm:text-xs md:text-sm font-medium">Address *</Label>
                      <Input id="address" value={address} onChange={(e) => setAddress(e.target.value)} required className="h-6 sm:h-8 md:h-9 lg:h-10 text-[8px] sm:text-xs md:text-sm px-2 md:px-1.5 sm:px-2 md:px-3 rounded sm:rounded-lg" />
                    </div>
                    <div className="sm:col-span-2 space-y-0.5 sm:space-y-1">
                      <Label htmlFor="description" className="text-[7px] sm:text-xs md:text-sm font-medium">Description *</Label>
                      <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} required className="text-[8px] sm:text-xs md:text-sm px-2 md:px-1.5 sm:px-2 md:px-3 py-1.5 md:py-1 sm:py-2 rounded sm:rounded-lg resize-none" />
                    </div>
                    <div className="space-y-0.5 sm:space-y-1">
                      <Label htmlFor="phoneNumber" className="text-[7px] sm:text-xs md:text-sm font-medium">Phone *</Label>
                      <Input id="phoneNumber" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} required className="h-6 sm:h-8 md:h-9 lg:h-10 text-[8px] sm:text-xs md:text-sm px-2 md:px-1.5 sm:px-2 md:px-3 rounded sm:rounded-lg" />
                    </div>
                    <div className="space-y-0.5 sm:space-y-1">
                      <Label htmlFor="zipCode" className="text-[7px] sm:text-xs md:text-sm font-medium">Zip Code *</Label>
                      <Input id="zipCode" value={zipCode} onChange={(e) => setZipCode(e.target.value)} required className="h-6 sm:h-8 md:h-9 lg:h-10 text-[8px] sm:text-xs md:text-sm px-2 md:px-1.5 sm:px-2 md:px-3 rounded sm:rounded-lg" />
                    </div>
                    <div className="space-y-0.5 sm:space-y-1">
                      <Label htmlFor="email" className="text-[7px] sm:text-xs md:text-sm font-medium">Email *</Label>
                      <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-6 sm:h-8 md:h-9 lg:h-10 text-[8px] sm:text-xs md:text-sm px-2 md:px-1.5 sm:px-2 md:px-3 rounded sm:rounded-lg" />
                    </div>
                    <div className="space-y-0.5 sm:space-y-1">
                      <Label htmlFor="storeNameColor" className="text-[7px] sm:text-xs md:text-sm font-medium">Store Name Color</Label>
                      <div className="flex items-center gap-2">
                        <input type="color" id="storeNameColor" value={storeNameColor} onChange={(e) => setStoreNameColor(e.target.value)} className="h-6 sm:h-8 md:h-9 lg:h-10 w-12 cursor-pointer p-0 border-0 rounded text-base" />
                        <span className="text-[8px] sm:text-xs md:text-sm text-gray-500">{storeNameColor}</span>
                      </div>
                    </div>
                  </div>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto h-6 sm:h-8 md:h-9 lg:h-10 text-[8px] sm:text-xs md:text-sm px-2 sm:px-3 md:px-4 rounded sm:rounded-lg"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 mr-0.5 sm:mr-1 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 mr-0.5 sm:mr-1" />
                        Update Store
                      </>
                    )}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="bank" className="space-y-1 sm:space-y-2 md:space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 sm:gap-3 md:gap-4 pt-1">
                  {[
                    { label: 'Account Holder', value: vendorInfo?.vendorBankInfo?.accountHolderName },
                    { label: 'Bank Name', value: vendorInfo?.vendorBankInfo?.bankName },
                    { label: 'Account Number', value: vendorInfo?.vendorBankInfo?.bankAccountNumber },
                  ].map((item) => (
                    <div key={item.label} className="space-y-0.5 sm:space-y-1">
                      <p className="text-[7px] sm:text-xs md:text-sm text-gray-400">{item.label}</p>
                      <p className="text-[8px] sm:text-xs md:text-sm font-medium text-gray-800 truncate">
                        {item.value || 'N/A'}
                      </p>
                    </div>
                  ))}
                </div>

                {!vendorInfo?.vendorBankInfo && (
                  <Alert className="mt-1 sm:mt-2 md:mt-3 bg-blue-50 text-blue-800 border-blue-200 p-1.5 sm:p-2 md:p-3 text-[8px] sm:text-xs md:text-sm">
                    <AlertCircle className="h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 text-blue-800 mr-1 inline" />
                    <AlertTitle className="text-[8px] sm:text-xs md:text-sm inline">Info</AlertTitle>
                    <AlertDescription className="text-[8px] sm:text-xs md:text-sm inline">
                      No bank info added. Go to <strong>Bank Information</strong> page.
                    </AlertDescription>
                  </Alert>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </ClientOnly>
  );
};

export default VendorSettings;
