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
import { Plus, Edit, Trash2, Truck, RefreshCw, Loader2, User } from 'lucide-react';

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

  const [formData, setFormData] = useState({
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

      <div className="flex flex-col gap-6 w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Delivery Personnel</h1>
            <p className="text-muted-foreground mt-1">Manage riders and drivers</p>
          </div>
          <Button onClick={() => handleOpenModal()} className="gap-2">
            <Plus className="w-4 h-4" /> Add Delivery Person
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Delivery Personnel</CardTitle>
            <CardDescription>
              A list of all registered delivery staff for your platform.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading && !isModalOpen ? (
              <div className="flex justify-center p-8">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              </div>
            ) : error ? (
              <div className="bg-red-50 text-red-500 p-4 rounded-md border border-red-100">
                {error}
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Vehicle</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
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
                              <div className="font-medium">{person.name}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col text-sm">
                              <span className="text-slate-900">{person.phoneNumber}</span>
                              <span className="text-slate-500">{person.email}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-medium">{person.vehicleType}</span>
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
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{isEditMode ? 'Edit Delivery Person' : 'Add Delivery Person'}</DialogTitle>
            <DialogDescription>
              {isEditMode ? "Update the details for this delivery person." : "Enter the details for the new delivery person."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 pt-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Name <span className="text-red-500">*</span></Label>
              <Input id="name" name="name" value={formData.name} onChange={handleInputChange} required placeholder="John Doe" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email <span className="text-red-500">*</span></Label>
              <Input id="email" name="email" type="email" value={formData.email} onChange={handleInputChange} required placeholder="john@example.com" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="phoneNumber">Phone Number <span className="text-red-500">*</span></Label>
              <Input id="phoneNumber" name="phoneNumber" value={formData.phoneNumber} onChange={handleInputChange} required placeholder="+234..." />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="vehicleType">Vehicle Type</Label>
                <Select value={formData.vehicleType} onValueChange={(val) => handleSelectChange('vehicleType', val)}>
                  <SelectTrigger>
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
              <div className="grid gap-2">
                <Label htmlFor="licensePlate">License Plate</Label>
                <Input id="licensePlate" name="licensePlate" value={formData.licensePlate} onChange={handleInputChange} placeholder="ABC-123" />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="status">Status</Label>
              <Select value={formData.status} onValueChange={(val) => handleSelectChange('status', val)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={handleCloseModal}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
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
