import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'next/router';
import Head from 'next/head';
import {
  fetchDeliveryPersonnel,
  createDeliveryPerson,
  updateDeliveryPerson,
  deleteDeliveryPerson,
  resetDeliveryStatus
} from '../../redux/slices/deliverySlice';
import AdminLayout from '@/components/admin/AdminLayout';
import { toast } from 'react-toastify';
import { Plus, Edit, Trash2, Truck, RefreshCw, Loader2, User, Phone, Mail, MapPin, Package, Navigation } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const DeliveryPersonnel = () => {
  const dispatch = useDispatch();
  const router = useRouter();

  const { adminInfo } = useSelector((state) => state.admin);
  const { deliveryPersonnel, loading, error, success } = useSelector((state) => state.delivery);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedId, setSelectedId] = useState(null);


    name: '',
    email: '',
    phoneNumber: '',
    vehicleType: 'Bike',
    licensePlate: '',
    status: 'Active'
  });

  const [activeTab, setActiveTab] = useState('personnel'); // 'personnel' or 'deliveries'

  // Mock Deliveries
  const mockDeliveries = [
    { id: "DEL-1049", orderId: "#10294", status: "in_transit", driver: "John Doe", location: "Afe Babalola Way", estimatedTime: "15 mins" },
    { id: "DEL-1050", orderId: "#10295", status: "picked_up", driver: "Sarah Smith", location: "Vendor Store (Campus Bites)", estimatedTime: "25 mins" },
    { id: "DEL-1051", orderId: "#10296", status: "delivered", driver: "Mike Johnson", location: "Talent Discovery Centre", estimatedTime: "Delivered at 10:30 AM" },
  ];

    name: '',
    email: '',
    phoneNumber: '',
    vehicleType: 'Bike',
    licensePlate: '',
    status: 'Active'
  });

  useEffect(() => {
    if (!adminInfo) {
      router.push('/login');
    } else {
      dispatch(fetchDeliveryPersonnel());
    }
  }, [adminInfo, dispatch, router]);

  useEffect(() => {
    if (success) {
      setIsModalOpen(false);
      resetForm();
      dispatch(resetDeliveryStatus());
    }
  }, [success, dispatch]);

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      phoneNumber: '',
      vehicleType: 'Bike',
      licensePlate: '',
      status: 'Active'
    });
    setIsEditMode(false);
    setSelectedId(null);
  };

  const handleOpenModal = (person = null) => {
    if (person) {
      setIsEditMode(true);
      setSelectedId(person._id);
      setFormData({
        name: person.name,
        email: person.email,
        phoneNumber: person.phoneNumber,
        vehicleType: person.vehicleType,
        licensePlate: person.licensePlate || '',
        status: person.status
      });
    } else {
      resetForm();
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    resetForm();
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSelectChange = (name, value) => {
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isEditMode) {
      dispatch(updateDeliveryPerson({ id: selectedId, personData: formData }));
    } else {
      dispatch(createDeliveryPerson(formData));
    }
  };

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this delivery person?')) {
      dispatch(deleteDeliveryPerson(id));
    }
  };

  return (
    <AdminLayout>
      <Head>
        <title>Delivery Personnel | AbuadSupply Admin</title>
      </Head>

      <div className="max-w-7xl mx-auto p-2 md:p-6 lg:p-8 space-y-3 md:space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 md:gap-4">
          <div>
            <h1 className="text-lg md:text-3xl font-bold tracking-tight">Delivery Personnel</h1>
            <p className="text-xs md:text-sm text-muted-foreground mt-0.5 md:mt-1">Manage riders and drivers</p>
          </div>
          <Button onClick={() => handleOpenModal()} className="gap-1.5 md:gap-2 text-xs md:text-sm px-3 py-2 md:px-4 md:py-2.5 h-auto">
            <Plus className="w-3.5 h-3.5 md:w-4 md:h-4" /> Add Delivery Person
          </Button>
        </div>

        
        <div className="flex border-b border-gray-100 mt-2 bg-white rounded-t-xl overflow-hidden shadow-sm">
          <button 
            className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors flex-1 sm:flex-none flex justify-center items-center gap-2 ${activeTab === 'personnel' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
            onClick={() => setActiveTab('personnel')}
          >
            <User className="w-4 h-4" /> Personnel Directory
          </button>
          <button 
            className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors flex-1 sm:flex-none flex justify-center items-center gap-2 ${activeTab === 'deliveries' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
            onClick={() => setActiveTab('deliveries')}
          >
            <Package className="w-4 h-4" /> Live Deliveries
          </button>
        </div>

        {activeTab === 'personnel' && (
<Card className="border-t-0 border-gray-100 shadow-sm rounded-t-none">
          <CardHeader className="p-3 md:p-6">
            <CardTitle className="text-sm md:text-xl">All Delivery Personnel</CardTitle>
            <CardDescription className="text-xs md:text-sm">
              A list of all registered delivery staff for your platform.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-3 md:p-6 pt-0 md:pt-0">
            {loading && !isModalOpen ? (
              <div className="flex justify-center p-6 md:p-8">
                <Loader2 className="w-6 h-6 md:w-8 md:h-8 animate-spin text-blue-600" />
              </div>
            ) : error ? (
              <div className="bg-red-50 text-red-500 p-3 md:p-4 rounded-md border border-red-100 text-xs md:text-sm">
                {error}
              </div>
            ) : (
              <>
                {/* ─── Mobile card view (hidden on md+) ─── */}
                <div className="block md:hidden space-y-2">
                  {deliveryPersonnel && deliveryPersonnel.length > 0 ? (
                    deliveryPersonnel.map((person) => (
                      <div key={person._id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
                              <User className="w-4 h-4 text-slate-500" />
                            </div>
                            <span className="font-semibold text-sm text-gray-900">{person.name}</span>
                          </div>
                          <Badge variant={person.status === 'Active' ? 'default' : 'secondary'} className={`text-[10px] px-2 py-0.5 ${person.status === 'Active' ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100' : ''}`}>
                            {person.status}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-1 text-xs text-gray-600">
                          <div className="flex items-center gap-1">
                            <Phone size={12} className="text-gray-400" />
                            <span>{person.phoneNumber}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Mail size={12} className="text-gray-400" />
                            <span className="truncate">{person.email}</span>
                          </div>
                          <div>
                            <span className="font-medium">Vehicle:</span> {person.vehicleType}
                          </div>
                          {person.licensePlate && (
                            <div>
                              <span className="font-medium">Plate:</span> {person.licensePlate}
                            </div>
                          )}
                        </div>
                        <div className="flex justify-end gap-1.5 pt-1 border-t border-gray-50">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleOpenModal(person)}>
                            <Edit className="w-3.5 h-3.5 text-blue-600" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDelete(person._id)}>
                            <Trash2 className="w-3.5 h-3.5 text-red-600" />
                          </Button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-xs text-muted-foreground">No delivery personnel found.</div>
                  )}
                </div>

                {/* ─── Desktop table (hidden on mobile) ─── */}
                <div className="hidden md:block rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">Name</TableHead>
                        <TableHead className="text-xs">Contact</TableHead>
                        <TableHead className="text-xs">Vehicle</TableHead>
                        <TableHead className="text-xs">Status</TableHead>
                        <TableHead className="text-right text-xs">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {deliveryPersonnel && deliveryPersonnel.length > 0 ? (
                        deliveryPersonnel.map((person) => (
                          <TableRow key={person._id}>
                            <TableCell>
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
                                  <User className="w-5 h-5 text-slate-500" />
                                </div>
                                <div className="font-medium text-sm">{person.name}</div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col text-sm">
                                <span className="text-slate-900">{person.phoneNumber}</span>
                                <span className="text-slate-500 text-xs">{person.email}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="font-medium text-sm">{person.vehicleType}</span>
                                {person.licensePlate && (
                                  <span className="text-xs text-slate-500">{person.licensePlate}</span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={person.status === 'Active' ? 'default' : 'secondary'} className={person.status === 'Active' ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100' : ''}>
                                {person.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button variant="ghost" size="icon" onClick={() => handleOpenModal(person)}>
                                  <Edit className="w-4 h-4 text-blue-600" />
                                </Button>
                                <Button variant="ghost" size="icon" onClick={() => handleDelete(person._id)}>
                                  <Trash2 className="w-4 h-4 text-red-600" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                            No delivery personnel found.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        )}

        {activeTab === 'deliveries' && (
          <Card className="border-t-0 border-gray-100 shadow-sm rounded-t-none">
            <CardHeader className="p-3 md:p-6 bg-gray-50/50">
              <CardTitle className="text-sm md:text-xl">Active Deliveries Tracking</CardTitle>
              <CardDescription className="text-xs md:text-sm">
                Monitor assigned orders, current location, and delivery status.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50/80">
                      <TableHead className="text-xs font-semibold">Delivery ID</TableHead>
                      <TableHead className="text-xs font-semibold">Order</TableHead>
                      <TableHead className="text-xs font-semibold">Driver</TableHead>
                      <TableHead className="text-xs font-semibold">Location / ETA</TableHead>
                      <TableHead className="text-xs font-semibold text-right">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockDeliveries.map((delivery) => (
                      <TableRow key={delivery.id} className="hover:bg-gray-50/50 transition">
                        <TableCell className="font-mono text-xs text-gray-500">{delivery.id}</TableCell>
                        <TableCell className="font-medium">{delivery.orderId}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Truck className="w-3.5 h-3.5 text-blue-500" />
                            <span className="text-sm text-gray-700">{delivery.driver}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <span className="text-sm text-gray-700 flex items-center gap-1"><MapPin className="w-3 h-3 text-red-500"/> {delivery.location}</span>
                            <span className="text-xs text-muted-foreground flex items-center gap-1"><Navigation className="w-3 h-3"/> {delivery.estimatedTime}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant="outline" className={
                            delivery.status === 'in_transit' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                            delivery.status === 'picked_up' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                            'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }>
                            {delivery.status.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

      </div>

      {/* ─── Modal – responsive ─── */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-sm md:max-w-[425px] p-4 md:p-6">
          <DialogHeader>
            <DialogTitle className="text-sm md:text-lg">{isEditMode ? 'Edit Delivery Person' : 'Add Delivery Person'}</DialogTitle>
            <DialogDescription className="text-xs md:text-sm">
              {isEditMode ? "Update the details for this delivery person." : "Enter the details for the new delivery person."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3 md:space-y-4 pt-2 md:pt-4">
            <div className="grid gap-1.5 md:gap-2">
              <Label htmlFor="name" className="text-xs md:text-sm">Name <span className="text-red-500">*</span></Label>
              <Input id="name" name="name" value={formData.name} onChange={handleInputChange} required placeholder="John Doe" className="text-sm h-8 md:h-10" />
            </div>
            <div className="grid gap-1.5 md:gap-2">
              <Label htmlFor="email" className="text-xs md:text-sm">Email <span className="text-red-500">*</span></Label>
              <Input id="email" name="email" type="email" value={formData.email} onChange={handleInputChange} required placeholder="john@example.com" className="text-sm h-8 md:h-10" />
            </div>
            <div className="grid gap-1.5 md:gap-2">
              <Label htmlFor="phoneNumber" className="text-xs md:text-sm">Phone Number <span className="text-red-500">*</span></Label>
              <Input id="phoneNumber" name="phoneNumber" value={formData.phoneNumber} onChange={handleInputChange} required placeholder="+234..." className="text-sm h-8 md:h-10" />
            </div>
            
            <div className="grid grid-cols-2 gap-3 md:gap-4">
              <div className="grid gap-1.5 md:gap-2">
                <Label htmlFor="vehicleType" className="text-xs md:text-sm">Vehicle Type</Label>
                <Select value={formData.vehicleType} onValueChange={(val) => handleSelectChange('vehicleType', val)}>
                  <SelectTrigger className="h-8 md:h-10 text-sm">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Bike">Bike</SelectItem>
                    <SelectItem value="Car">Car</SelectItem>
                    <SelectItem value="Van">Van</SelectItem>
                    <SelectItem value="Truck">Truck</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5 md:gap-2">
                <Label htmlFor="licensePlate" className="text-xs md:text-sm">License Plate</Label>
                <Input id="licensePlate" name="licensePlate" value={formData.licensePlate} onChange={handleInputChange} placeholder="ABC-123" className="text-sm h-8 md:h-10" />
              </div>
            </div>

            <div className="grid gap-1.5 md:gap-2">
              <Label htmlFor="status" className="text-xs md:text-sm">Status</Label>
              <Select value={formData.status} onValueChange={(val) => handleSelectChange('status', val)}>
                <SelectTrigger className="h-8 md:h-10 text-sm">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="pt-2 md:pt-4 gap-2">
              <Button type="button" variant="outline" onClick={handleCloseModal} className="text-xs md:text-sm h-8 md:h-10">
                Cancel
              </Button>
              <Button type="submit" disabled={loading} className="text-xs md:text-sm h-8 md:h-10">
                {loading && <Loader2 className="mr-1.5 h-3.5 w-3.5 md:h-4 md:w-4 animate-spin" />}
                {isEditMode ? 'Update' : 'Save'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default DeliveryPersonnel;