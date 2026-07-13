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

  // Initialize local state from vendorInfo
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
        // Update local preview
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
      <div className="min-h-screen bg-gray-50 p-4 sm:p-6 md:p-8">
        <Card className="max-w-4xl mx-auto shadow-sm">
          <CardHeader className="bg-primary text-primary-foreground rounded-t-lg">
            <CardTitle className="text-2xl font-bold">Vendor Settings</CardTitle>
            <CardDescription className="text-primary-foreground/80">
              Manage your store profile and bank details
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 md:p-8">
            <Tabs defaultValue="store" className="w-full">
              <TabsList className="grid w-full grid-cols-2 max-w-[400px] mb-8">
                <TabsTrigger value="store">Store Information</TabsTrigger>
                <TabsTrigger value="bank">Bank Information</TabsTrigger>
              </TabsList>
              
              <TabsContent value="store">
                {/* Avatar Section */}
                <div className="flex justify-center mb-8">
                  <div className="relative">
                    <Avatar className="w-32 h-32 border-4 border-primary">
                      <AvatarImage src={avatarSrc} alt="Store Avatar" className="object-cover" />
                      <AvatarFallback className="bg-gray-100">
                        <Store className="w-12 h-12 text-gray-400" />
                      </AvatarFallback>
                    </Avatar>
                    <label className="absolute bottom-0 right-0 bg-white p-2 rounded-full shadow-md cursor-pointer hover:bg-gray-50 transition-colors">
                      <input type="file" hidden accept="image/*" onChange={handleImage} disabled={avatarUploading} />
                      {avatarUploading ? (
                        <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
                      ) : (
                        <Camera className="w-5 h-5 text-green-500" />
                      )}
                    </label>
                  </div>
                </div>

                <form onSubmit={updateVendorHandler} className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="name">Store Name <span className="text-red-500">*</span></Label>
                      <Input
                        id="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="address">Address <span className="text-red-500">*</span></Label>
                      <Input
                        id="address"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="description">Description <span className="text-red-500">*</span></Label>
                      <Textarea
                        id="description"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows={4}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phoneNumber">Phone Number <span className="text-red-500">*</span></Label>
                      <Input
                        id="phoneNumber"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="zipCode">Zip Code <span className="text-red-500">*</span></Label>
                      <Input
                        id="zipCode"
                        value={zipCode}
                        onChange={(e) => setZipCode(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="email">Email Address <span className="text-red-500">*</span></Label>
                      <Input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="pt-2">
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full sm:w-auto"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          Update Store Information
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </TabsContent>

              <TabsContent value="bank">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4">
                  <div className="space-y-1">
                    <p className="text-sm text-gray-500">Account Holder</p>
                    <p className="font-medium">{vendorInfo?.vendorBankInfo?.accountHolderName || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-gray-500">Bank Name</p>
                    <p className="font-medium">{vendorInfo?.vendorBankInfo?.bankName || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-gray-500">Account Number</p>
                    <p className="font-medium">{vendorInfo?.vendorBankInfo?.bankAccountNumber || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-gray-500">IBAN</p>
                    <p className="font-medium">{vendorInfo?.vendorBankInfo?.iban || 'N/A'}</p>
                  </div>
                </div>

                {!vendorInfo?.vendorBankInfo && (
                  <Alert className="mt-6 bg-blue-50 text-blue-800 border-blue-200">
                    <AlertCircle className="h-4 w-4 text-blue-800" />
                    <AlertTitle>Information</AlertTitle>
                    <AlertDescription>
                      No bank information added yet. Please go to the{' '}
                      <strong>Bank Information</strong> page to add your bank details.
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