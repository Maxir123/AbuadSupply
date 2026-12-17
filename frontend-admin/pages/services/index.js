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

      <div className="p-3 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl mx-auto">
        {/* ── Header Section ── */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
          <div>
            <h1 className="text-xl sm:text-3xl font-bold tracking-tight flex items-center gap-2">
              <Briefcase className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 shrink-0" />
              Campus Services
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">Manage platform services like tutoring and event planning.</p>
          </div>
          <Link href="/services/create" className="w-full sm:w-auto">
            <Button className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-xs sm:text-sm h-9 sm:h-10">
              <Plus className="mr-1.5 h-4 w-4" /> Add New Service
            </Button>
          </Link>
        </div>

        {/* ── Content Card ── */}
        <Card className="border-gray-200/80 shadow-sm">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
            <CardTitle className="text-base sm:text-lg">All Services</CardTitle>
            <CardDescription className="text-xs sm:text-sm">A list of all campus services registered on the platform.</CardDescription>
          </CardHeader>
          <CardContent className="p-3 sm:p-6 pt-2 sm:pt-2">
            {loading ? (
              <div className="flex justify-center p-8">
                <span className="animate-spin h-8 w-8 border-4 border-blue-600 rounded-full border-t-transparent"></span>
              </div>
            ) : services && services.length > 0 ? (
              <>
                {/* ── MOBILE VIEW (Stacked Cards, No Table) ── */}
                <div className="grid grid-cols-1 gap-3 md:hidden">
                  {services.map((service) => (
                    <div key={service._id} className="bg-white border border-gray-100 rounded-xl p-3.5 shadow-sm space-y-3">
                      {/* Top Row: Image, Title, Status */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 relative rounded-lg overflow-hidden bg-gray-100 shrink-0 border border-gray-100">
                            <Image
                              src={service.image?.url || '/placeholder.png'}
                              alt={service.title}
                              layout="fill"
                              objectFit="cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-semibold text-sm text-gray-900 truncate">{service.title}</h3>
                            <Badge variant="outline" className="mt-1 text-[10px] px-1.5 py-0">
                              {service.category}
                            </Badge>
                          </div>
                        </div>
                        <Badge className={`shrink-0 text-[10px] px-2 py-0.5 ${
                          service.isActive 
                            ? "bg-green-100 text-green-800 border-green-200" 
                            : "bg-gray-100 text-gray-800 border-gray-200"
                        }`}>
                          {service.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>

                      {/* Middle Row: Price & Phone */}
                      <div className="flex items-center justify-between text-xs bg-gray-50/80 p-2.5 rounded-lg border border-gray-100/60">
                        <div>
                          <span className="text-gray-400 block text-[10px]">Starting Price</span>
                          <span className="font-bold text-gray-900">₦{service.startingPrice?.toLocaleString()}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-gray-400 block text-[10px]">Phone Number</span>
                          <span className="font-medium text-gray-800">{service.phoneNumber}</span>
                        </div>
                      </div>

                      {/* Bottom Row: Actions */}
                      <div className="grid grid-cols-3 gap-2 pt-1 border-t border-gray-100">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs font-medium w-full"
                          onClick={() => handleToggle(service._id)}
                        >
                          <Power className={`h-3.5 w-3.5 mr-1 shrink-0 ${service.isActive ? 'text-red-500' : 'text-green-500'}`} />
                          {service.isActive ? 'Disable' : 'Enable'}
                        </Button>

                        <Link href={`/services/edit/${service._id}`} className="w-full">
                          <Button variant="outline" size="sm" className="h-8 text-xs font-medium w-full text-blue-600 hover:text-blue-700">
                            <Edit className="h-3.5 w-3.5 mr-1 shrink-0" /> Edit
                          </Button>
                        </Link>

                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs font-medium w-full text-red-600 hover:text-red-700"
                          onClick={() => handleDelete(service._id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-1 shrink-0" /> Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* ── DESKTOP VIEW (Standard Table) ── */}
                <div className="hidden md:block overflow-x-auto rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[80px]">Image</TableHead>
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
                            <div className="w-10 h-10 relative rounded-md overflow-hidden bg-gray-100 border">
                              <Image
                                src={service.image?.url || '/placeholder.png'}
                                alt={service.title}
                                layout="fill"
                                objectFit="cover"
                              />
                            </div>
                          </TableCell>
                          <TableCell className="font-medium text-gray-900">{service.title}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{service.category}</Badge>
                          </TableCell>
                          <TableCell className="font-semibold">₦{service.startingPrice?.toLocaleString()}</TableCell>
                          <TableCell className="text-gray-600">{service.phoneNumber}</TableCell>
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
              </>
            ) : (
              <div className="text-center py-10 text-gray-500 text-xs sm:text-sm">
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