import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/router";
import { Trash2, Plus, MapPin, Loader2, Building, CheckCircle } from "lucide-react";
import { Country, State, City } from "country-state-city";
import { toast } from "react-toastify";

// Local imports (Redux slices)
import { addUserAddress, deleteUserAddress } from "@/redux/slices/userSlice";

// Shadcn UI components
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const ABUAD_HOSTELS = [
  "Male Hostel 1", "Male Hostel 2", "Male Hostel 3", "Male Hostel 4", "Male Hostel 5", "Male Hostel 6", "Male Hostel 7", "Male medical hostel 1", "Male medical hostel 2",
  "Female Hostel 1", "Female Hostel 2", "Female Hostel 3", "Female Hostel 4", "Female Hostel 5", "Female Hostel 6", "Female medical hostel 1", "Female medical hostel 2",
  "Staff Quarters",
];

const Address = () => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deliveryType, setDeliveryType] = useState("campus"); // 'campus' | 'external'
  
  // External form state
  const [country, setCountry] = useState("");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [street, setStreet] = useState("");
  const [landmark, setLandmark] = useState("");
  
  // Campus form state
  const [hostelName, setHostelName] = useState("");
  const [roomNumber, setRoomNumber] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const [isDefault, setIsDefault] = useState(false);

  const [isClient, setIsClient] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(null); 
  const { userInfo } = useSelector((state) => state.user);
  const dispatch = useDispatch();

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    let addressData = { deliveryType, isDefault };

    if (deliveryType === "campus") {
      if (!hostelName || !roomNumber || !phoneNumber) {
        toast.error("Please fill all required campus fields!");
        return;
      }
      addressData = { ...addressData, hostelName, roomNumber, phoneNumber, addressType: "On-Campus" };
    } else {
      if (!country || !state || !city || !street) {
        toast.error("Please fill all required external fields!");
        return;
      }
      addressData = { ...addressData, country, state, city, street, zipCode, landmark, addressType: "Off-Campus" };
    }

    setSubmitting(true);
    const result = await dispatch(addUserAddress(addressData));
    if (result.type === "user/addUserAddress/fulfilled") {
      toast.success(result.payload.message);
      setOpen(false);
      resetForm();
    } else if (result.type === "user/addUserAddress/rejected") {
      toast.error(result.payload);
    }
    setSubmitting(false);
  };

  const resetForm = () => {
    setCountry("");
    setState("");
    setCity("");
    setStreet("");
    setZipCode("");
    setLandmark("");
    setHostelName("");
    setRoomNumber("");
    setPhoneNumber("");
    setIsDefault(false);
  };

  const handleDelete = async (addressId) => {
    if (!window.confirm("Are you sure you want to delete this address?")) return;
    setDeleteLoading(addressId);
    const result = await dispatch(deleteUserAddress(addressId));
    if (result.type === "user/deleteUserAddress/fulfilled") {
      toast.success(result.payload.message);
    } else if (result.type === "user/deleteUserAddress/rejected") {
      toast.error(result.payload);
    }
    setDeleteLoading(null);
  };

  const useForCheckout = (address) => {
    const payload = address.deliveryType === "campus" 
      ? { deliveryType: "campus", hostelName: address.hostelName, roomNumber: address.roomNumber, phoneNumber: address.phoneNumber }
      : { ...address, deliveryType: "external" };
    
    localStorage.setItem("shippingAddress", JSON.stringify(payload));
    toast.success("Address set for checkout!");
    router.push("/checkout/shipping-address");
  };

  if (!isClient) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Loader2 className="animate-spin h-8 w-8 text-blue-600" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto md:mt-6 mb-10 px-2 sm:px-4">
      <Card className="shadow-sm border-gray-200">
        <CardHeader className="bg-gray-50/50 border-b border-gray-100 rounded-t-xl px-6 py-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <CardTitle className="text-2xl font-bold tracking-tight text-gray-900 flex items-center gap-2">
              <MapPin className="h-6 w-6 text-blue-600" />
              My Addresses
            </CardTitle>
            <CardDescription className="text-gray-500 mt-1">
              Manage your delivery addresses
            </CardDescription>
          </div>
          <Button onClick={() => setOpen(true)} className="flex items-center gap-2">
            <Plus size={16} /> Add New Address
          </Button>
        </CardHeader>

        <CardContent className="p-6">
          {userInfo?.addresses?.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {userInfo.addresses.map((item) => (
                <Card key={item._id} className={`relative overflow-hidden group hover:shadow-md transition-shadow ${item.isDefault ? "border-blue-400 bg-blue-50/20" : ""}`}>
                  <CardContent className="p-5">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={`font-semibold uppercase tracking-wider text-[10px] ${item.deliveryType === 'campus' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                          {item.deliveryType === 'campus' ? 'On-Campus' : 'Off-Campus'}
                        </Badge>
                        {item.isDefault && (
                          <Badge className="bg-blue-600 text-white hover:bg-blue-700 text-[10px]">
                            Default
                          </Badge>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(item._id)}
                        disabled={deleteLoading === item._id}
                        className="text-gray-400 hover:text-red-500 hover:bg-red-50 h-8 w-8"
                        title="Delete address"
                      >
                        {deleteLoading === item._id ? (
                          <Loader2 className="animate-spin h-4 w-4 text-red-500" />
                        ) : (
                          <Trash2 size={16} />
                        )}
                      </Button>
                    </div>
                    
                    {item.deliveryType === "campus" ? (
                      <div className="space-y-1 text-gray-600 min-h-[80px]">
                        <p className="font-medium text-gray-900 text-lg mb-1 leading-snug flex items-center gap-2">
                          <Building className="h-4 w-4 text-blue-500" /> {item.hostelName}
                        </p>
                        <p className="text-sm">Room: {item.roomNumber}</p>
                        <p className="text-sm">Phone: {item.phoneNumber}</p>
                      </div>
                    ) : (
                      <div className="space-y-1 text-gray-600 min-h-[80px]">
                        <p className="font-medium text-gray-900 text-lg mb-1 leading-snug">
                          {item.street}
                        </p>
                        <p className="text-sm">
                          {item.city}, {item.country}
                        </p>
                        {item.landmark && <p className="text-sm text-gray-500">Landmark: {item.landmark}</p>}
                        {item.zipCode && <p className="text-sm text-gray-500">Zip Code: {item.zipCode}</p>}
                      </div>
                    )}

                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <Button 
                        variant="outline" 
                        className="w-full border-blue-200 text-blue-700 hover:bg-blue-50 hover:text-blue-800"
                        onClick={() => useForCheckout(item)}
                      >
                        Use for Checkout
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 px-4 bg-gray-50/50 rounded-xl border border-dashed border-gray-200">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-full shadow-sm mb-4">
                <MapPin size={28} className="text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No saved addresses</h3>
              <p className="text-gray-500 max-w-sm mx-auto">
                You don't have any addresses saved yet. Add one to make checkout faster.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Address Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[500px] bg-white z-50">
          <DialogHeader>
            <DialogTitle>Add New Address</DialogTitle>
            <DialogDescription>
              Select your delivery type and enter the details below.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <Tabs value={deliveryType} onValueChange={setDeliveryType} className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-4">
                <TabsTrigger value="campus">On-Campus</TabsTrigger>
                <TabsTrigger value="external">Off-Campus</TabsTrigger>
              </TabsList>
              
              <TabsContent value="campus" className="space-y-4">
                <div className="space-y-2">
                  <Label>Hostel Name</Label>
                  <Select value={hostelName} onValueChange={setHostelName} required={deliveryType === 'campus'}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Hostel" />
                    </SelectTrigger>
                    <SelectContent className="bg-white z-50">
                      {ABUAD_HOSTELS.map((item) => (
                        <SelectItem key={item} value={item}>
                          {item}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Room Number</Label>
                  <Input
                    type="text"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    required={deliveryType === 'campus'}
                    placeholder="e.g. A-12, B304"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone Number</Label>
                  <Input
                    type="text"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    required={deliveryType === 'campus'}
                    placeholder="e.g. 08012345678"
                  />
                </div>
              </TabsContent>

              <TabsContent value="external" className="space-y-4">
                <div className="space-y-2">
                  <Label>Country</Label>
                  <Select value={country} onValueChange={setCountry} required={deliveryType === 'external'}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Country" />
                    </SelectTrigger>
                    <SelectContent className="bg-white z-50">
                      {Country.getAllCountries().map((item) => (
                        <SelectItem key={item.isoCode} value={item.isoCode}>
                          {item.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>State / Region</Label>
                  <Select value={state} onValueChange={setState} disabled={!country} required={deliveryType === 'external'}>
                    <SelectTrigger>
                      <SelectValue placeholder={country ? "Select State" : "Select Country first"} />
                    </SelectTrigger>
                    <SelectContent className="bg-white z-50">
                      {State.getStatesOfCountry(country).map((item) => (
                        <SelectItem key={item.isoCode} value={item.isoCode}>
                          {item.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>City</Label>
                  <Select value={city} onValueChange={setCity} disabled={!state} required={deliveryType === 'external'}>
                    <SelectTrigger>
                      <SelectValue placeholder={state ? "Select City" : "Select State first"} />
                    </SelectTrigger>
                    <SelectContent className="bg-white z-50">
                      {City.getCitiesOfState(country, state).map((item) => (
                        <SelectItem key={item.name} value={item.name}>
                          {item.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Street Address</Label>
                  <Input
                    type="text"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    required={deliveryType === 'external'}
                    placeholder="House number, street name"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Zip Code (Optional)</Label>
                    <Input
                      type="number"
                      value={zipCode}
                      onChange={(e) => setZipCode(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Landmark (Optional)</Label>
                    <Input
                      type="text"
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      placeholder="e.g. Opposite the bank"
                    />
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex items-center space-x-2 pt-2">
              <input 
                type="checkbox"
                id="default" 
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label
                htmlFor="default"
                className="text-sm font-medium leading-none cursor-pointer"
              >
                Set as default address
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t mt-4 border-gray-100">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {submitting ? "Saving..." : "Save Address"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Address;