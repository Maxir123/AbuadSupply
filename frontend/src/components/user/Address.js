import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Trash2, Plus, MapPin, Loader2 } from "lucide-react";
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

const Address = () => {
  const [open, setOpen] = useState(false);
  const [country, setCountry] = useState("");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [street, setStreet] = useState("");
  const [addressType, setAddressType] = useState("");
  const [isClient, setIsClient] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(null); 
  const { userInfo } = useSelector((state) => state.user);
  const dispatch = useDispatch();

  useEffect(() => {
    setIsClient(true);
  }, []);

  const addressTypeData = [{ name: "Home" }, { name: "Office" }];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (addressType === "" || country === "" || state === "" || city === "") {
      toast.error("Please fill all the fields!");
      return;
    }
    setSubmitting(true);
    const addressData = {
      country,
      state,
      city,
      street,
      zipCode,
      addressType,
    };
    const result = await dispatch(addUserAddress(addressData));
    if (result.type === "user/addUserAddress/fulfilled") {
      toast.success(result.payload.message);
      setOpen(false);
      // Reset form
      setCountry("");
      setState("");
      setCity("");
      setStreet("");
      setZipCode("");
      setAddressType("");
    } else if (result.type === "user/addUserAddress/rejected") {
      toast.error(result.payload);
    }
    setSubmitting(false);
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
                <Card key={item._id} className="relative overflow-hidden group hover:shadow-md transition-shadow">
                  <CardContent className="p-5">
                    <div className="flex justify-between items-start mb-3">
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 font-semibold uppercase tracking-wider text-[10px]">
                        {item.addressType}
                      </Badge>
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
                    <div className="space-y-1 text-gray-600">
                      <p className="font-medium text-gray-900 text-lg mb-1 leading-snug">
                        {item.street}
                      </p>
                      <p className="text-sm">
                        {item.city}, {item.country}
                      </p>
                      <p className="text-sm text-gray-500 mt-2">Zip Code: {item.zipCode}</p>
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
                You don&apos;t have any addresses saved yet. Add one to make checkout faster.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Address Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Address</DialogTitle>
            <DialogDescription>
              Enter your new delivery address details below.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Country</Label>
              <Select value={country} onValueChange={setCountry} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select Country" />
                </SelectTrigger>
                <SelectContent>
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
              <Select value={state} onValueChange={setState} disabled={!country} required>
                <SelectTrigger>
                  <SelectValue placeholder={country ? "Select State" : "Select Country first"} />
                </SelectTrigger>
                <SelectContent>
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
              <Select value={city} onValueChange={setCity} disabled={!state} required>
                <SelectTrigger>
                  <SelectValue placeholder={state ? "Select City" : "Select State first"} />
                </SelectTrigger>
                <SelectContent>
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
                required
                placeholder="House number, street name"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Zip Code</Label>
                <Input
                  type="number"
                  value={zipCode}
                  onChange={(e) => setZipCode(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Address Type</Label>
                <Select value={addressType} onValueChange={setAddressType} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Type" />
                  </SelectTrigger>
                  <SelectContent>
                    {addressTypeData.map((item) => (
                      <SelectItem key={item.name} value={item.name}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {submitting ? "Adding..." : "Add Address"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Address;