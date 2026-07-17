import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Link from 'next/link';
import { createAdminService, resetServiceStatus } from '../../redux/slices/adminServiceSlice';
import AdminLayout from '@/components/admin/AdminLayout';
import { ArrowLeft, Save, UploadCloud } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from 'react-toastify';

const CreateService = () => {
  const dispatch = useDispatch();
  const router = useRouter();

  const { adminInfo } = useSelector((state) => state.admin);
  const { loading, success, error } = useSelector((state) => state.adminService);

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

  const categories = ['Birthday Arrangement', 'Event Decoration', 'Tutoring', 'Photography', 'Hair/Beauty', 'Other'];

  useEffect(() => {
    if (!adminInfo) {
      router.push('/login');
    }
  }, [adminInfo, router]);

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

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!imageFile) {
      toast.error('Please upload an image for the service');
      return;
    }

    const data = new FormData();
    Object.keys(formData).forEach((key) => {
      data.append(key, formData[key]);
    });
    data.append('images', imageFile);

    dispatch(createAdminService(data));
  };

  return (
    <AdminLayout>
      <Head>
        <title>Create Service | AbuadSupply Admin</title>
      </Head>

      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/services">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Create Campus Service</h1>
            <p className="text-muted-foreground mt-1">Add a new service offering to the platform.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <Card>
            <CardHeader>
              <CardTitle>Service Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    name="title"
                    placeholder="e.g. Birthday Surprise Package"
                    value={formData.title}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category *</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData((prev) => ({ ...prev, category: value }))}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="startingPrice">Starting Price (₦) *</Label>
                  <Input
                    id="startingPrice"
                    name="startingPrice"
                    type="number"
                    min="0"
                    placeholder="e.g. 15000"
                    value={formData.startingPrice}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phoneNumber">WhatsApp Phone Number *</Label>
                  <Input
                    id="phoneNumber"
                    name="phoneNumber"
                    placeholder="e.g. 08012345678 or 2348012345678"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    required
                  />
                  <p className="text-xs text-muted-foreground">Will be formatted for WhatsApp automatically.</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  name="description"
                  placeholder="Provide full details about the service..."
                  rows={5}
                  value={formData.description}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Service Image *</Label>
                <div className="border-2 border-dashed rounded-md p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-gray-50 transition-colors"
                     onClick={() => document.getElementById('image-upload').click()}
                >
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="h-48 object-contain rounded-md" />
                  ) : (
                    <div className="flex flex-col items-center">
                      <UploadCloud className="h-10 w-10 text-gray-400 mb-2" />
                      <p className="text-sm font-medium">Click to upload an image</p>
                      <p className="text-xs text-muted-foreground mt-1">JPEG, PNG, WEBP up to 5MB</p>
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

              <div className="flex justify-end pt-4">
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700 w-full md:w-auto" disabled={loading}>
                  {loading ? 'Creating...' : (
                    <><Save className="mr-2 h-4 w-4" /> Create Service</>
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

export default CreateService;
