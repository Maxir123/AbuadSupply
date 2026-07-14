// Third-party library imports
import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { Camera, Store, Save, Loader2, AlertCircle } from 'lucide-react';

// Local imports (Redux slice and component)
import { updateVendorAvatar, updateVendorInformation } from '@/redux/slices/vendorSlice';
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

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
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
    }
  }, [vendorInfo]);

  const updateVendorHandler = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const result = await dispatch(
        updateVendorInformation({
          name,
          description,
          address,
          phoneNumber,
          zipCode,
          email,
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
    }
  };

  const handleImage = async (e) => {
    const file = e.target.files[0];
    if (!file) {
      toast.error('No file selected.');
      return;
    }
    setAvatarUploading(true);
    try {
      const result = await dispatch(updateVendorAvatar({ id: vendorInfo._id, avatar: file }));
      if (result.type === 'vendor/updateVendorAvatar/fulfilled') {
        toast.success('Avatar updated successfully!');
        const reader = new FileReader();
        reader.onload = () => setAvatar(reader.result);
        reader.readAsDataURL(file);
      } else {
        throw new Error(result.payload || 'Error updating avatar');
      }
    } catch (error) {
      toast.error(error.message || 'Something went wrong.');
    } finally {
      setAvatarUploading(false);
    }
  };

  const avatarSrc = avatar || '/images/store-backup.png';

  if (isLoading) {
    return <Loader />;
  }

  return (
    <ClientOnly>
      <div className="min-h-screen bg-gray-50 p-0.5 sm:p-1">
        <Card className="max-w-4xl mx-auto shadow-sm border-0 rounded-lg">
          {/* ── Header – ultra compact ── */}
          <CardHeader className="bg-primary text-primary-foreground rounded-t-lg p-2">
            <CardTitle className="text-[10px] font-bold">Vendor Settings</CardTitle>
            <CardDescription className="text-[8px] text-primary-foreground/80">
              Manage your store profile and bank details
            </CardDescription>
          </CardHeader>
          <CardContent className="p-1.5">
            <Tabs defaultValue="store" className="w-full">
              <TabsList className="grid w-full grid-cols-2 max-w-[300px] h-7 mb-2">
                <TabsTrigger value="store" className="text-[8px]">Store</TabsTrigger>
                <TabsTrigger value="bank" className="text-[8px]">Bank</TabsTrigger>
              </TabsList>

              <TabsContent value="store" className="space-y-1.5">
                {/* Avatar – smaller */}
                <div className="flex justify-center mb-1.5">
                  <div className="relative">
                    <Avatar className="w-16 h-16 border-2 border-primary">
                      <AvatarImage src={avatarSrc} alt="Store Avatar" className="object-cover" />
                      <AvatarFallback className="bg-gray-100">
                        <Store className="w-6 h-6 text-gray-400" />
                      </AvatarFallback>
                    </Avatar>
                    <label className="absolute bottom-0 right-0 bg-white p-1 rounded-full shadow cursor-pointer hover:bg-gray-50 transition-colors">
                      <input type="file" hidden accept="image/*" onChange={handleImage} disabled={avatarUploading} />
                      {avatarUploading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-gray-500" />
                      ) : (
                        <Camera className="w-3.5 h-3.5 text-green-500" />
                      )}
                    </label>
                  </div>
                </div>

                <form onSubmit={updateVendorHandler} className="space-y-1.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <div className="space-y-0.5">
                      <Label htmlFor="name" className="text-[7px] font-medium">Store Name *</Label>
                      <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required className="h-6 text-[8px] px-1.5 rounded" />
                    </div>
                    <div className="space-y-0.5">
                      <Label htmlFor="address" className="text-[7px] font-medium">Address *</Label>
                      <Input id="address" value={address} onChange={(e) => setAddress(e.target.value)} required className="h-6 text-[8px] px-1.5 rounded" />
                    </div>
                    <div className="sm:col-span-2 space-y-0.5">
                      <Label htmlFor="description" className="text-[7px] font-medium">Description *</Label>
                      <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} required className="text-[8px] px-1.5 py-1 rounded resize-none" />
                    </div>
                    <div className="space-y-0.5">
                      <Label htmlFor="phoneNumber" className="text-[7px] font-medium">Phone *</Label>
                      <Input id="phoneNumber" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} required className="h-6 text-[8px] px-1.5 rounded" />
                    </div>
                    <div className="space-y-0.5">
                      <Label htmlFor="zipCode" className="text-[7px] font-medium">Zip Code *</Label>
                      <Input id="zipCode" value={zipCode} onChange={(e) => setZipCode(e.target.value)} required className="h-6 text-[8px] px-1.5 rounded" />
                    </div>
                    <div className="sm:col-span-2 space-y-0.5">
                      <Label htmlFor="email" className="text-[7px] font-medium">Email *</Label>
                      <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-6 text-[8px] px-1.5 rounded" />
                    </div>
                  </div>
                  <Button type="submit" disabled={isSubmitting} className="w-full sm:w-auto h-6 text-[8px] px-2">
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-3 h-3 mr-0.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-3 h-3 mr-0.5" />
                        Update Store
                      </>
                    )}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="bank" className="space-y-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1">
                  {[
                    { label: 'Account Holder', value: vendorInfo?.vendorBankInfo?.accountHolderName },
                    { label: 'Bank Name', value: vendorInfo?.vendorBankInfo?.bankName },
                    { label: 'Account Number', value: vendorInfo?.vendorBankInfo?.bankAccountNumber },
                    { label: 'IBAN', value: vendorInfo?.vendorBankInfo?.iban },
                  ].map((item) => (
                    <div key={item.label} className="space-y-0.5">
                      <p className="text-[7px] text-gray-400">{item.label}</p>
                      <p className="text-[8px] font-medium text-gray-800 truncate">{item.value || 'N/A'}</p>
                    </div>
                  ))}
                </div>

                {!vendorInfo?.vendorBankInfo && (
                  <Alert className="mt-1 bg-blue-50 text-blue-800 border-blue-200 p-1.5 text-[8px]">
                    <AlertCircle className="h-3 w-3 text-blue-800 mr-1 inline" />
                    <AlertTitle className="text-[8px] inline">Info</AlertTitle>
                    <AlertDescription className="text-[8px] inline">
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