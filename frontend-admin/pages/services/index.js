import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import {
  fetchAdminServices,
  deleteAdminService,
  toggleServiceStatus,
  resetServiceStatus,
} from '../../redux/slices/adminServiceSlice';
import AdminLayout from '@/components/admin/AdminLayout';
import { Plus, Edit, Trash2, Power, Briefcase } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from 'react-toastify';

const ServicesIndex = () => {
  const dispatch = useDispatch();
  const router = useRouter();

  const { adminInfo } = useSelector((state) => state.admin);
  const { services, loading, error, success } = useSelector((state) => state.adminService);

  useEffect(() => {
    if (!adminInfo) {
      router.push('/login');
    } else {
      dispatch(fetchAdminServices());
    }
  }, [adminInfo, dispatch, router]);

  useEffect(() => {
    if (success) {
      dispatch(resetServiceStatus());
    }
    if (error) {
      toast.error(error);
      dispatch(resetServiceStatus());
    }
  }, [success, error, dispatch]);

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this service?')) {
      dispatch(deleteAdminService(id));
    }
  };

  const handleToggle = (id) => {
    dispatch(toggleServiceStatus(id));
  };

  return (
    <AdminLayout>
      <Head>
        <title>Campus Services | AbuadSupply Admin</title>
      </Head>

      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <Briefcase className="h-8 w-8 text-blue-600" />
              Campus Services
            </h1>
            <p className="text-muted-foreground mt-1">Manage platform services like tutoring and event planning.</p>
          </div>
          <Link href="/services/create">
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="mr-2 h-4 w-4" /> Add New Service
            </Button>
          </Link>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Services</CardTitle>
            <CardDescription>A list of all campus services registered on the platform.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center p-8"><span className="animate-spin h-8 w-8 border-4 border-blue-600 rounded-full border-t-transparent"></span></div>
            ) : services && services.length > 0 ? (
              <div className="overflow-x-auto rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Image</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Starting Price</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {services.map((service) => (
                      <TableRow key={service._id}>
                        <TableCell>
                          <div className="w-12 h-12 relative rounded-md overflow-hidden bg-gray-100">
                            <Image
                              src={service.image?.url || '/placeholder.png'}
                              alt={service.title}
                              layout="fill"
                              objectFit="cover"
                            />
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">{service.title}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{service.category}</Badge>
                        </TableCell>
                        <TableCell>₦{service.startingPrice.toLocaleString()}</TableCell>
                        <TableCell>{service.phoneNumber}</TableCell>
                        <TableCell>
                          <Badge className={service.isActive ? "bg-green-100 text-green-800 border-green-200" : "bg-gray-100 text-gray-800 border-gray-200"}>
                            {service.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleToggle(service._id)}
                            title={service.isActive ? 'Deactivate' : 'Activate'}
                          >
                            <Power className={`h-4 w-4 ${service.isActive ? 'text-red-500' : 'text-green-500'}`} />
                          </Button>
                          <Link href={`/services/edit/${service._id}`}>
                            <Button variant="outline" size="sm" className="text-blue-600 hover:text-blue-700">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => handleDelete(service._id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-10 text-gray-500">
                No services found. Click "Add New Service" to create one.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default ServicesIndex;
