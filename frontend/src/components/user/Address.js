import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/router";
import { Trash2, Plus, MapPin, Loader2, Building } from "lucide-react";
import { Country, State, City } from "country-state-city";
import { toast } from "react-toastify";
import { addUserAddress, deleteUserAddress } from "@/redux/slices/userSlice";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const Address = () => {
  const router = useRouter();
  const dispatch = useDispatch();
  const { userInfo } = useSelector((s) => s.user);

  const [open, setOpen] = useState(false);
  const [country, setCountry] = useState("NG");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [street, setStreet] = useState("");
  const [landmark, setLandmark] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [addressType, setAddressType] = useState("Home");
  const [isDefault, setIsDefault] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => setIsClient(true), []);

  const resetForm = () => {
    setCountry("NG"); setState(""); setCity(""); setStreet(""); setZipCode(""); setLandmark("");
    setPhoneNumber(""); setAddressType("Home"); setIsDefault(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!country || !state || !city || !street) {
      return toast.error("Please fill country, state, city, and street address");
    }
    const countryObj = Country.getCountryByCode(country);
    const stateObj = State.getStateByCodeAndCountry(state, country);
    const data = {
      deliveryType: "delivery",
      isDefault,
      country: countryObj?.name || "Nigeria",
      state: stateObj?.name || state,
      city,
      street: street.trim(),
      zipCode: zipCode.trim(),
      landmark: landmark.trim(),
      phoneNumber: phoneNumber.trim(),
      addressType,
    };
    setSubmitting(true);
    const result = await dispatch(addUserAddress(data));
    if (result.type === "user/addUserAddress/fulfilled") { toast.success(result.payload.message); setOpen(false); resetForm(); }
    else if (result.type === "user/addUserAddress/rejected") toast.error(result.payload);
    setSubmitting(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this address?")) return;
    setDeleteLoading(id);
    const result = await dispatch(deleteUserAddress(id));
    if (result.type === "user/deleteUserAddress/fulfilled") toast.success(result.payload.message);
    else toast.error(result.payload);
    setDeleteLoading(null);
  };

  const handleUseForCheckout = (address) => {
    const payload = {
      ...address,
      deliveryType: address.deliveryType === "pickup" ? "pickup" : "delivery",
    };
    localStorage.setItem("shippingAddress", JSON.stringify(payload));
    toast.success("Address set for checkout!");
    router.push("/checkout/shipping-address");
  };

  if (!isClient) return <div className="flex justify-center items-center min-h-[60vh]"><Loader2 className="h-6 w-6 animate-spin text-blue-600" /></div>;

  return (
    <div className="w-full max-w-4xl mx-auto px-2 py-3 md:py-6">
      <Card className="shadow-sm border-gray-200">
        <CardHeader className="bg-gray-50/50 border-b px-3 py-2.5 md:px-5 md:py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <CardTitle className="text-sm md:text-lg font-bold flex items-center gap-1.5">
              <MapPin className="h-5 md:h-4 w-5 md:w-4 md:h-5 md:w-5 text-blue-600" /> My Addresses
            </CardTitle>
            <CardDescription className="text-[10px] md:text-sm text-gray-500">Manage your delivery addresses</CardDescription>
          </div>
          <Button onClick={() => setOpen(true)} className="h-7 md:h-9 px-3 text-sm md:text-xs md:text-sm flex items-center gap-1">
            <Plus size={14} /> Add New
          </Button>
        </CardHeader>

        <CardContent className="p-3 md:p-5">
          {userInfo?.addresses?.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-5">
              {userInfo.addresses.map((item) => (
                <Card key={item._id} className={`relative overflow-hidden hover:shadow-md transition-shadow ${item.isDefault ? "border-blue-400 bg-blue-50/20" : ""}`}>
                  <CardContent className="p-3 md:p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge variant="outline" className="text-[8px] md:text-[10px] px-1.5 py-0 uppercase tracking-wider bg-emerald-50 text-emerald-700 border-emerald-200">
                          {item.addressType || (item.deliveryType === 'pickup' ? 'Pickup' : 'Delivery')}
                        </Badge>
                        {item.isDefault && <Badge className="bg-blue-600 text-white text-[8px] md:text-[10px] px-2 md:px-1.5 py-0">Default</Badge>}
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(item._id)} disabled={deleteLoading === item._id} className="h-6 w-6 text-gray-400 hover:text-red-500">
                        {deleteLoading === item._id ? <Loader2 className="h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 animate-spin" /> : <Trash2 size={13} />}
                      </Button>
                    </div>

                    {item.deliveryType === "campus" ? (
                      <div className="space-y-0.5 text-gray-600 min-h-[60px]">
                        <p className="font-medium text-gray-900 text-sm md:text-base flex items-center gap-1.5">
                          <Building className="h-5 md:h-4 md:h-3.5 w-5 md:w-4 md:w-3.5 text-blue-500" /> {item.hostelName}
                        </p>
                        <p className="text-[10px] md:text-sm">Room: {item.roomNumber}</p>
                        <p className="text-[10px] md:text-sm">Phone: {item.phoneNumber}</p>
                      </div>
                    ) : (
                      <div className="space-y-0.5 text-gray-600 min-h-[60px]">
                        <p className="font-medium text-gray-900 text-sm md:text-base">{item.street}</p>
                        <p className="text-[10px] md:text-sm">{[item.city, item.state, item.country].filter(Boolean).join(", ")}</p>
                        {item.landmark && <p className="text-[10px] text-gray-500">Landmark: {item.landmark}</p>}
                        {item.phoneNumber && <p className="text-[10px] text-gray-500">Phone: {item.phoneNumber}</p>}
                      </div>
                    )}

                    <div className="mt-3 pt-3 border-t border-gray-100">
                      <Button variant="outline" className="w-full text-[10px] md:text-xs h-7 md:h-8 border-blue-200 text-blue-700 hover:bg-blue-50" onClick={() => handleUseForCheckout(item)}>
                        Use for Checkout
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 px-3 bg-gray-50/50 rounded-xl border border-dashed border-gray-200">
              <MapPin size={24} className="text-gray-400 mx-auto mb-2" />
              <h3 className="text-sm font-medium text-gray-900">No saved addresses</h3>
              <p className="text-sm md:text-xs text-gray-500 max-w-xs mx-auto">Add one to make checkout faster.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-md bg-white z-50 p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle className="text-base md:text-lg">Add Delivery Address</DialogTitle>
            <DialogDescription className="text-sm md:text-xs md:text-sm">Enter your delivery details in Nigeria.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3 py-1.5 md:py-1">
            <div className="space-y-3">
              <div>
                <Label className="text-sm md:text-xs md:text-sm">Country</Label>
                <Select value={country} onValueChange={(v) => { setCountry(v); setState(""); setCity(""); }} required>
                  <SelectTrigger className="h-8 md:h-9 text-sm md:text-xs"><SelectValue placeholder="Select Country" /></SelectTrigger>
                  <SelectContent className="bg-white z-50">
                    {Country.getAllCountries().map((c) => <SelectItem key={c.isoCode} value={c.isoCode} className="text-sm md:text-xs">{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-sm md:text-xs md:text-sm">State</Label>
                  <Select value={state} onValueChange={(v) => { setState(v); setCity(""); }} disabled={!country} required>
                    <SelectTrigger className="h-8 md:h-9 text-sm md:text-xs"><SelectValue placeholder={country ? "Select State" : "Country first"} /></SelectTrigger>
                    <SelectContent className="bg-white z-50">
                      {State.getStatesOfCountry(country).map((s) => <SelectItem key={s.isoCode} value={s.isoCode} className="text-sm md:text-xs">{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm md:text-xs md:text-sm">City</Label>
                  <Select value={city} onValueChange={setCity} disabled={!state} required>
                    <SelectTrigger className="h-8 md:h-9 text-sm md:text-xs"><SelectValue placeholder={state ? "Select City" : "State first"} /></SelectTrigger>
                    <SelectContent className="bg-white z-50">
                      {City.getCitiesOfState(country, state).map((c) => <SelectItem key={c.name} value={c.name} className="text-sm md:text-xs">{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label className="text-sm md:text-xs md:text-sm">Street Address</Label>
                <Input type="text" value={street} onChange={(e) => setStreet(e.target.value)} required placeholder="House number, street name, area" className="h-8 md:h-9 text-sm md:text-xs" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-sm md:text-xs md:text-sm">Phone Number</Label>
                  <Input type="tel" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="08012345678" className="h-8 md:h-9 text-sm md:text-xs" />
                </div>
                <div>
                  <Label className="text-sm md:text-xs md:text-sm">Address Label</Label>
                  <Select value={addressType} onValueChange={setAddressType}>
                    <SelectTrigger className="h-8 md:h-9 text-sm md:text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-white z-50">
                      {["Home", "Work", "Other"].map((t) => <SelectItem key={t} value={t} className="text-sm md:text-xs">{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-sm md:text-xs md:text-sm">Postal Code (Opt.)</Label>
                  <Input type="text" value={zipCode} onChange={(e) => setZipCode(e.target.value)} className="h-8 md:h-9 text-sm md:text-xs" />
                </div>
                <div>
                  <Label className="text-sm md:text-xs md:text-sm">Landmark (Opt.)</Label>
                  <Input type="text" value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="Nearest bus stop / junction" className="h-8 md:h-9 text-sm md:text-xs" />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input type="checkbox" id="default" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="h-5 md:h-4 md:h-3.5 w-5 md:w-4 md:w-3.5 rounded border-gray-300 text-blue-600 text-base" />
              <label htmlFor="default" className="text-sm md:text-xs md:text-sm cursor-pointer">Set as default</label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={submitting} className="h-7 md:h-8 text-sm md:text-xs">Cancel</Button>
              <Button type="submit" disabled={submitting} className="h-7 md:h-8 text-sm md:text-xs flex items-center gap-1">
                {submitting && <Loader2 className="h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 animate-spin" />}
                {submitting ? "Saving..." : "Save"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Address;