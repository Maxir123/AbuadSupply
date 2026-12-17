import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Link from 'next/link';
import { updateAdminService, fetchAdminServices, resetServiceStatus } from '../../../redux/slices/adminServiceSlice';
import AdminLayout from '@/components/admin/AdminLayout';
import { ArrowLeft, Save, UploadCloud } from 'lucide-react';
import { compressImage } from '@/utils/imageCompression';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from 'react-toastify';

const EditService = () => {
  const dispatch = useDispatch();
  const router = useRouter();
  const { id } = router.query;

  const { adminInfo } = useSelector((state) => state.admin);
  const { services, loading, success, error } = useSelector((state) => state.adminService);

  const [formData, setFormData] = useState({
    title: '',
    category: '',
    description: '',
    phoneNumber: '',
    startingPrice: '',
    isActive: true,
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const categories = [
    'All',
    'Hair & Beauty',
    'Events & Parties',
    'Photo & Video',
    'Design & Creative',
    'Tech & Programming',
    'Music & Audio',
    'Other',
  ];
  useEffect(() => {
    if (!adminInfo) {
      router.push('/login');
    } else {
      if (services.length === 0) {
        dispatch(fetchAdminServices());
      }
    }
  }, [adminInfo, dispatch, router, services.length]);

  useEffect(() => {
    if (id && services.length > 0) {
      const existingService = services.find((s) => s._id === id);
      if (existingService) {
        setFormData({
          title: existingService.title,
          category: existingService.category,
          description: existingService.description,
          phoneNumber: existingService.phoneNumber,
          startingPrice: existingService.startingPrice,
          isActive: existingService.isActive,
        });
        setImagePreview(existingService.image?.url);
      } else {
        toast.error('Service not found');
        router.push('/services');
      }
    }
  }, [id, services, router]);

  useEffect(() => {
    if (success) {
      dispatch(resetServiceStatus());
      router.push('/services');
    }
    if (error) {
      toast.error(error);
      dispatch(resetServiceStatus());
    }
  }, [success, error, dispatch, router]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      try {
        const compressedFile = await compressImage(file, 1024, 1024, 0.8);
        setImageFile(compressedFile);
        const reader = new FileReader();
        reader.onloadend = () => {
          setImagePreview(reader.result);
        };
        reader.readAsDataURL(compressedFile);
      } catch (error) {
        toast.error('Failed to compress image');
        console.error(error);
      }
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const data = new FormData();
    Object.keys(formData).forEach((key) => {
      data.append(key, formData[key]);
    });
    
    if (imageFile) {
      data.append('images', imageFile);
    }

    dispatch(updateAdminService({ id, serviceData: data }));
  };

  return (
    <AdminLayout>
      <Head>
        <title>Edit Service | AbuadSupply Admin</title>
      </Head>

      <div className="p-3 sm:p-6 max-w-3xl mx-auto space-y-4 sm:space-y-6">
        {/* ── Header Section ── */}
        <div className="flex items-center gap-2.5 sm:gap-4">
          <Link href="/services" className="shrink-0">
            <Button variant="outline" size="icon" className="h-8 w-8 sm:h-10 sm:w-10">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-gray-900">Edit Campus Service</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">Update details and pricing for this campus service.</p>
          </div>
        </div>

        {/* ── Form Card ── */}
        <form onSubmit={handleSubmit}>
          <Card className="border-gray-200/80 shadow-sm">
            <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4 border-b border-gray-100/60">
              <CardTitle className="text-base sm:text-lg">Service Details</CardTitle>
              <CardDescription className="text-xs sm:text-sm">Modify the core information for this offering.</CardDescription>
            </CardHeader>
            <CardContent className="p-4 sm:p-6 space-y-4 sm:space-y-6 pt-4 sm:pt-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-6">
                <div className="space-y-1.5 sm:space-y-2">
                  <Label htmlFor="title" className="text-xs sm:text-sm font-medium">Title *</Label>
                  <Input
                    id="title"
                    name="title"
                    placeholder="e.g. Birthday Surprise Package"
                    value={formData.title}
                    onChange={handleChange}
                    className="h-9 sm:h-10 text-xs sm:text-sm"
                    required
                  />
                </div>

                <div className="space-y-1.5 sm:space-y-2">
                  <Label htmlFor="category" className="text-xs sm:text-sm font-medium">Category *</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData((prev) => ({ ...prev, category: value }))}
                    required
                  >
                    <SelectTrigger className="h-9 sm:h-10 text-xs sm:text-sm">
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat} value={cat} className="text-xs sm:text-sm">{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5 sm:space-y-2">
                  <Label htmlFor="startingPrice" className="text-xs sm:text-sm font-medium">Starting Price (₦) *</Label>
                  <Input
                    id="startingPrice"
                    name="startingPrice"
                    type="number"
                    min="0"
                    placeholder="e.g. 15000"
                    value={formData.startingPrice}
                    onChange={handleChange}
                    className="h-9 sm:h-10 text-xs sm:text-sm"
                    required
                  />
                </div>

                <div className="space-y-1.5 sm:space-y-2">
                  <Label htmlFor="phoneNumber" className="text-xs sm:text-sm font-medium">WhatsApp Phone Number *</Label>
                  <Input
                    id="phoneNumber"
                    name="phoneNumber"
                    placeholder="e.g. 08012345678 or 2348012345678"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    className="h-9 sm:h-10 text-xs sm:text-sm"
                    required
                  />
                  <p className="text-[10px] sm:text-xs text-muted-foreground">Will be formatted for WhatsApp automatically.</p>
                </div>
              </div>

              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="description" className="text-xs sm:text-sm font-medium">Description *</Label>
                <Textarea
                  id="description"
                  name="description"
                  placeholder="Provide full details about the service..."
                  rows={4}
                  value={formData.description}
                  onChange={handleChange}
                  className="text-xs sm:text-sm resize-none"
                  required
                />
              </div>

              <div className="space-y-1.5 sm:space-y-2">
                <Label className="text-xs sm:text-sm font-medium">Service Image (Optional)</Label>
                <div 
                  className="border-2 border-dashed border-gray-200 rounded-lg p-4 sm:p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-gray-50/80 transition-colors bg-gray-50/30"
                  onClick={() => document.getElementById('image-upload').click()}
                >
                  {imagePreview ? (
                    <div className="space-y-2 w-full flex flex-col items-center">
                      <img src={imagePreview} alt="Preview" className="h-36 sm:h-48 object-contain rounded-md border border-gray-100 bg-white p-1" />
                      <p className="text-[11px] sm:text-xs text-blue-600 font-medium hover:underline">Click to upload a replacement image</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center py-2 sm:py-4">
                      <UploadCloud className="h-8 w-8 sm:h-10 sm:w-10 text-gray-400 mb-1.5 sm:mb-2" />
                      <p className="text-xs sm:text-sm font-medium text-gray-700">Click to upload a replacement image</p>
                      <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">JPEG, PNG, WEBP up to 5MB</p>
                    </div>
                  )}
                  <input
                    id="image-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageChange}
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2 sm:pt-4 border-t border-gray-100">
                <Button 
                  type="submit" 
                  className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto text-xs sm:text-sm h-9 sm:h-10 font-medium shadow-sm" 
                  disabled={loading}
                >
                  {loading ? 'Updating...' : (
                    <><Save className="mr-1.5 h-4 w-4" /> Update Service</>
                  )}
                </Button>
              </div>

            </CardContent>
          </Card>
        </form>
      </div>
    </AdminLayout>
  );
};

export default EditService;