// React & Next
import { useEffect, useState, useRef, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { useDispatch, useSelector } from "react-redux";
// Utils
import axios from "@/utils/axiosInstance";
import { toast } from "react-toastify";
import { Country, State, City } from "country-state-city";
// UI – internal
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
// UI – external
import {
  Stepper,
  Step,
  StepLabel,
  MenuItem,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select as MSelect,
} from "@mui/material";
import { HiOutlineMinus, HiOutlineTrash, HiPlus } from "react-icons/hi";
import { MdLocationOn, MdApartment } from "react-icons/md";
// Redux slices
import {
  resetCheckout,
  setOrderItems,
  setShippingAddress,
} from "@/redux/slices/checkoutSlice";
import { removeItemFromCart } from "@/redux/slices/cartSlice";
import { addUserAddress } from "@/redux/slices/userSlice";
// Assets
import fallbackImage from "../../../public/images/fallbackImage.jpg";

// ─────────────────────────────────────────────
//  CONSTANTS
// ─────────────────────────────────────────────
const formatNaira = (amount) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount || 0);

const steps = ["User Login", "Shipping Address", "Payment Method", "Place Order"];

const FREE_SHIPPING_THRESHOLD = 50000;
const SHIPPING_COST = 5000;
const CAMPUS_DELIVERY_FEE = 1000; // ₦1000 flat campus fee

// All ABUAD hostels — update this list as needed
const ABUAD_HOSTELS = [
  // Male Hostels
  "Male Hostel 1",
  "Male Hostel 2",
  "Male Hostel 3",
  "Male Hostel 4",
  "Male Hostel 5",
  "Male Hostel 6",
  "Male Hostel 7",
  "Male medical hostel 1",
  "Male medical hostel 2",
  // Female Hostels
  "Female Hostel 1",
  "Female Hostel 2",
  "Female Hostel 3",
  "Female Hostel 4",
  "Female Hostel 5",
  "Female Hostel 6",
  "Female medical hostel 1",
  "Female medical hostel 2",

  "Staff Quarters",
];


// ─────────────────────────────────────────────
//  COMPONENT
// ─────────────────────────────────────────────
const ShippingAddress = ({ categories }) => {
  const router = useRouter();
  const dispatch = useDispatch();

  const { userInfo } = useSelector((state) => state.user);
  const { orderItems } = useSelector((state) => state.checkout);
  const addresses = useMemo(
    () => (Array.isArray(userInfo?.addresses) ? userInfo.addresses : []),
    [userInfo?.addresses]
  );

  // Delivery type: "campus" | "external"
  const [deliveryType, setDeliveryType] = useState("campus");

  // Campus delivery form
  const [campusForm, setCampusForm] = useState({
    hostelName: "",
    roomNumber: "",
    phoneNumber: "",
  });

  // External address state
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addrForm, setAddrForm] = useState({
    country: null,
    state: null,
    city: null,
    street: "",
    zipCode: "",
    addressType: "Home",
  });

  const [isMounted, setIsMounted] = useState(false);
  const [isContinuing, setIsContinuing] = useState(false);
  const hasRedirected = useRef(false);

  // ── Bootstrap ──────────────────────────────
  useEffect(() => {
    const storedCartItems = JSON.parse(localStorage.getItem("cartItems")) || [];
    dispatch(setOrderItems(storedCartItems));

    const storedShipping = JSON.parse(localStorage.getItem("shippingAddress")) || null;
    if (storedShipping) {
      if (storedShipping.deliveryType === "campus") {
        setDeliveryType("campus");
        setCampusForm({
          hostelName: storedShipping.hostelName || "",
          roomNumber: storedShipping.roomNumber || "",
          phoneNumber: storedShipping.phoneNumber || "",
        });
      } else if (storedShipping.deliveryType === "external") {
        setDeliveryType("external");
        setSelectedAddress(storedShipping);
      }
      dispatch(setShippingAddress(storedShipping));
    }
    setIsMounted(true);
  }, [dispatch]);

  // Auto-select first saved address for external delivery
  useEffect(() => {
    if (deliveryType === "external" && addresses.length > 0 && !selectedAddress) {
      const homeAddress =
        addresses.find((a) => a.addressType === "Home") || addresses[0];
      setSelectedAddress(homeAddress);
      dispatch(setShippingAddress({ ...homeAddress, deliveryType: "external" }));
      localStorage.setItem(
        "shippingAddress",
        JSON.stringify({ ...homeAddress, deliveryType: "external" })
      );
    }
  }, [deliveryType, addresses, selectedAddress, dispatch]);

  // Redirect on empty cart
  useEffect(() => {
    if (isMounted && orderItems.length === 0 && !hasRedirected.current) {
      hasRedirected.current = true;
      localStorage.removeItem("shippingAddress");
      dispatch(resetCheckout());
      router.push("/");
    }
  }, [orderItems, isMounted, dispatch, router]);

  // ── Delivery type switch ───────────────────
  const handleDeliveryTypeChange = (type) => {
    setDeliveryType(type);
    // Clear stored address when switching
    localStorage.removeItem("shippingAddress");
    dispatch(setShippingAddress(null));
    setSelectedAddress(null);
  };

  // ── Campus form handler ────────────────────
  const handleCampusFormChange = (field, value) => {
    setCampusForm((prev) => ({ ...prev, [field]: value }));
  };

  // ── External address selection ─────────────
  const handleAddressSelection = (address) => {
    const payload = { ...address, deliveryType: "external" };
    setSelectedAddress(payload);
    dispatch(setShippingAddress(payload));
    localStorage.setItem("shippingAddress", JSON.stringify(payload));
  };

  // ── Continue to payment ────────────────────
  const handleContinueToPayment = () => {
    if (deliveryType === "campus") {
      const { hostelName, roomNumber, phoneNumber } = campusForm;
      if (!hostelName || !roomNumber.trim() || !phoneNumber.trim()) {
        toast.error("Please fill in all campus delivery fields.");
        return;
      }
      if (!/^\d{10,11}$/.test(phoneNumber.replace(/\s/g, ""))) {
        toast.error("Please enter a valid Nigerian phone number.");
        return;
      }
        const payload = {
          deliveryType: "campus",

          // campus fields
          hostelName,
          roomNumber: roomNumber.trim(),
          phoneNumber: phoneNumber.trim(),

          // fallback fields for compatibility
          street: `${hostelName} Room ${roomNumber.trim()}`,
          city: "ABUAD",
          state: "Ekiti",
          country: "Nigeria",
          zipCode: "360001",
        };
      dispatch(setShippingAddress(payload));
      localStorage.setItem("shippingAddress", JSON.stringify(payload));
    } else {
      if (!selectedAddress) {
        toast.error("Please select or add a shipping address.");
        return;
      }
      const payload = { ...selectedAddress, deliveryType: "external" };
      dispatch(setShippingAddress(payload));
      localStorage.setItem("shippingAddress", JSON.stringify(payload));
    }
    setIsContinuing(true);
    router.push("/checkout/payment-method");
  };

  // ── Cart handlers ──────────────────────────
  const handleIncrement = (itemId) => {
    const updated = orderItems.map((item) =>
      item._id === itemId ? { ...item, qty: item.qty + 1 } : item
    );
    dispatch(setOrderItems(updated));
    localStorage.setItem("cartItems", JSON.stringify(updated));
  };

  const handleDecrement = (itemId) => {
    const updated = orderItems.map((item) =>
      item._id === itemId
        ? { ...item, qty: item.qty > 1 ? item.qty - 1 : 1 }
        : item
    );
    dispatch(setOrderItems(updated));
    localStorage.setItem("cartItems", JSON.stringify(updated));
  };

  const handleRemoveItem = (itemId) => {
    const updated = orderItems.filter((item) => item._id !== itemId);
    dispatch(setOrderItems(updated));
    localStorage.setItem("cartItems", JSON.stringify(updated));
    dispatch(removeItemFromCart(itemId));
    if (updated.length === 0 && isMounted && !hasRedirected.current) {
      hasRedirected.current = true;
      dispatch(resetCheckout());
      setTimeout(() => router.push("/"), 2000);
    }
  };

  // ── Totals ─────────────────────────────────
  const totalItemPrice = orderItems.reduce(
    (acc, item) => acc + (parseFloat(item.price ?? item.discountPrice) || 0) * item.qty,
    0
  );
  const shippingCost =
    deliveryType === "campus"
      ? CAMPUS_DELIVERY_FEE
      : totalItemPrice > FREE_SHIPPING_THRESHOLD
      ? 0
      : SHIPPING_COST;
  const finalTotal = totalItemPrice + shippingCost;

  // ── Address modal helpers ──────────────────
  const countryOptions = Country.getAllCountries();
  const stateOptions = addrForm.country
    ? State.getStatesOfCountry(addrForm.country.isoCode)
    : [];
  const cityOptions =
    addrForm.country && addrForm.state
      ? City.getCitiesOfState(addrForm.country.isoCode, addrForm.state.isoCode)
      : [];

  if (!isMounted) return null;

  // ── Render ─────────────────────────────────
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Header categories={categories} />

      {/* Stepper */}
      <div className="flex justify-center py-6 px-4">
        <Stepper activeStep={1} alternativeLabel className="w-full max-w-2xl">
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>
      </div>

      <div className="container mx-auto px-2 py-4 md:px-4 md:py-8 flex flex-col lg:flex-row gap-4 md:gap-8">
        <div className="flex-1 space-y-4 md:space-y-6">

          {/* ── DELIVERY TYPE TOGGLE ── */}
          <Card className="shadow-md rounded-xl border border-gray-100">
            <CardContent className="p-3 md:p-6">
              <h3 className="text-lg md:text-xl font-semibold mb-3 md:mb-4">Delivery Method</h3>
              <div className="grid grid-cols-2 gap-2 md:gap-4">
                {/* Campus */}
                <button
                  onClick={() => handleDeliveryTypeChange("campus")}
                  className={`flex flex-col items-center justify-center gap-1 md:gap-2 p-2 md:p-4 rounded-xl border-2 transition-all ${
                    deliveryType === "campus"
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-gray-200 bg-white text-gray-600 hover:border-blue-300"
                  }`}
                >
                  <MdApartment className="w-5 h-5 md:w-7 md:h-7" />
                  <span className="font-semibold text-[11px] md:text-sm text-center leading-tight">Campus Delivery</span>
                  <span className="text-[9px] md:text-xs text-gray-500 text-center">
                    Hostel drop-off · {formatNaira(CAMPUS_DELIVERY_FEE)}
                  </span>
                  {deliveryType === "campus" && (
                    <span className="text-xs bg-blue-600 text-white px-2 py-0.5 rounded-full">
                      Selected
                    </span>
                  )}
                </button>

                {/* External */}
                <button
                  onClick={() => handleDeliveryTypeChange("external")}
                  className={`flex flex-col items-center justify-center gap-1 md:gap-2 p-2 md:p-4 rounded-xl border-2 transition-all ${
                    deliveryType === "external"
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-gray-200 bg-white text-gray-600 hover:border-blue-300"
                  }`}
                >
                  <MdLocationOn className="w-5 h-5 md:w-7 md:h-7" />
                  <span className="font-semibold text-[11px] md:text-sm text-center leading-tight">External Delivery</span>
                  <span className="text-[9px] md:text-xs text-gray-500 text-center">
                    Off-campus ·{" "}
                    {totalItemPrice > FREE_SHIPPING_THRESHOLD
                      ? "Free"
                      : formatNaira(SHIPPING_COST)}
                  </span>
                  {deliveryType === "external" && (
                    <span className="text-xs bg-blue-600 text-white px-2 py-0.5 rounded-full">
                      Selected
                    </span>
                  )}
                </button>
              </div>
            </CardContent>
          </Card>

          {/* ── CAMPUS DELIVERY FORM ── */}
          {deliveryType === "campus" && (
            <Card className="shadow-md rounded-xl border border-gray-100">
              <CardContent className="p-3 md:p-6">
                <h3 className="text-lg md:text-xl font-semibold mb-1">Campus Delivery Details</h3>
                <p className="text-xs md:text-sm text-gray-500 mb-3 md:mb-5">
                  Your order will be delivered to your hostel room.
                </p>

                {/* Hostel selector */}
                <FormControl fullWidth margin="normal">
                  <InputLabel>Hostel Name *</InputLabel>
                  <MSelect
                    label="Hostel Name *"
                    value={campusForm.hostelName}
                    onChange={(e) =>
                      handleCampusFormChange("hostelName", e.target.value)
                    }
                  >
                    {ABUAD_HOSTELS.map((h) => (
                      <MenuItem key={h} value={h}>
                        {h}
                      </MenuItem>
                    ))}
                  </MSelect>
                </FormControl>

                {/* Room number */}
                <TextField
                  fullWidth
                  margin="normal"
                  label="Room Number *"
                  placeholder="e.g. B12, 204, A-05"
                  value={campusForm.roomNumber}
                  onChange={(e) =>
                    handleCampusFormChange("roomNumber", e.target.value)
                  }
                />

                {/* Phone number */}
                <TextField
                  fullWidth
                  margin="normal"
                  label="Phone Number *"
                  placeholder="e.g. 08012345678"
                  value={campusForm.phoneNumber}
                  onChange={(e) =>
                    handleCampusFormChange("phoneNumber", e.target.value)
                  }
                  helperText="Vendor will call this number when they arrive."
                />

                {/* Preview */}
                {campusForm.hostelName && campusForm.roomNumber && (
                  <div className="mt-5 bg-blue-50 border border-blue-100 rounded-lg p-4 text-sm text-blue-800">
                    <p className="font-semibold mb-1">📍 Delivery Location</p>
                    <p>
                      {campusForm.hostelName}, Room {campusForm.roomNumber}
                    </p>
                    {campusForm.phoneNumber && (
                      <p className="text-gray-600 mt-1">📞 {campusForm.phoneNumber}</p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* ── EXTERNAL ADDRESS FORM ── */}
          {deliveryType === "external" && userInfo && (
            <Card className="shadow-md rounded-xl border border-gray-100">
              <CardContent className="p-6">
                <h3 className="text-xl font-semibold mb-4">Shipping Address</h3>
                <Button
                  variant="outline"
                  size="sm"
                  className="mb-4 border-gray-300 text-gray-700 hover:bg-gray-50"
                  onClick={() => {
                    if (!userInfo?._id) {
                      toast.info("Please sign in to add a shipping address.");
                      router.push(
                        `/user/login?redirect=${encodeURIComponent(router.asPath)}`
                      );
                      return;
                    }
                    setAddOpen(true);
                  }}
                >
                  + Add New Address
                </Button>

                {addresses.length > 1 && (
                  <div className="mb-4">
                    <Typography className="text-gray-700 font-medium mb-1">
                      Select Address
                    </Typography>
                    <MSelect
                      fullWidth
                      value={selectedAddress?.addressType || ""}
                      onChange={(e) => {
                        const addr = addresses.find(
                          (a) => a.addressType === e.target.value
                        );
                        handleAddressSelection(addr);
                      }}
                    >
                      {addresses.map((addr) => (
                        <MenuItem key={addr._id} value={addr.addressType}>
                          {addr.addressType} – {addr.street}
                        </MenuItem>
                      ))}
                    </MSelect>
                  </div>
                )}

                {selectedAddress ? (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="font-medium">{userInfo?.name}</p>
                    <p className="text-gray-600 text-sm">{userInfo?.email}</p>
                    <p className="text-gray-700 mt-2">
                      {selectedAddress.street}, {selectedAddress.zipCode},{" "}
                      {selectedAddress.city}, {selectedAddress.country}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-4 border-gray-300"
                    >
                      Edit
                    </Button>
                  </div>
                ) : (
                  <Typography className="text-gray-500">
                    No saved addresses. Click <b>Add New</b> to enter one.
                  </Typography>
                )}
              </CardContent>
            </Card>
          )}

          {/* ── ORDER ITEMS ── */}
          {orderItems.length > 0 ? (
            <Card className="shadow-md rounded-xl border border-gray-100">
              <CardContent className="p-6">
                <h3 className="text-xl font-semibold mb-4">Order Items</h3>
                <div className="hidden md:grid grid-cols-4 gap-4 pb-3 border-b text-gray-500 text-sm font-medium">
                  <span>Item</span>
                  <span className="text-center">Quantity</span>
                  <span className="text-right">Price</span>
                  <span className="text-right">Action</span>
                </div>
                {orderItems.map((item) => (
                  <div
                    key={item._id}
                    className="flex flex-col md:grid md:grid-cols-4 gap-4 py-4 border-b last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      <Link href={`/product/${item._id}`} passHref>
                        <div className="relative w-16 h-16 bg-gray-100 rounded-md overflow-hidden flex-shrink-0">
                          <Image
                            src={item.images?.[0]?.url || fallbackImage}
                            alt={item.name}
                            fill
                            className="object-contain p-1"
                            sizes="64px"
                          />
                        </div>
                      </Link>
                      <span className="text-sm font-medium line-clamp-2">
                        {item.name}
                      </span>
                    </div>

                    <div className="flex items-center justify-start md:justify-center gap-2">
                      <button
                        onClick={() => item.qty > 1 && handleDecrement(item._id)}
                        disabled={item.qty <= 1}
                        className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center disabled:opacity-50 transition"
                      >
                        <HiOutlineMinus size={14} />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">
                        {item.qty}
                      </span>
                      <button
                        onClick={() => handleIncrement(item._id)}
                        className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition"
                      >
                        <HiPlus size={14} />
                      </button>
                    </div>

                    <div className="text-right">
                      <span className="font-semibold text-gray-800">
                        {formatNaira(
                          (parseFloat(item.price ?? item.discountPrice) || 0) * item.qty
                        )}
                      </span>
                    </div>

                    <div className="flex justify-end">
                      <button
                        onClick={() => handleRemoveItem(item._id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <HiOutlineTrash size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500">Your cart is empty.</p>
              <Link href="/">
                <Button className="mt-4 bg-blue-600 hover:bg-blue-700 text-white">
                  Continue Shopping
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* ── ORDER SUMMARY ── */}
        <div className="w-full lg:w-1/3">
          <Card className="shadow-md rounded-xl border border-gray-100 sticky top-24">
            <CardContent className="p-6">
              <h3 className="text-xl font-semibold mb-4">Order Summary</h3>
              <div className="space-y-3">
                <div className="flex justify-between text-gray-600">
                  <span>Items</span>
                  <span>{formatNaira(totalItemPrice)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>
                    {deliveryType === "campus"
                      ? "Campus Delivery Fee"
                      : "Shipping"}
                  </span>
                  <span>
                    {deliveryType === "external" && shippingCost === 0
                      ? "Free"
                      : formatNaira(shippingCost)}
                  </span>
                </div>

                {/* Campus delivery note */}
                {deliveryType === "campus" && (
                  <p className="text-xs text-blue-600 bg-blue-50 px-3 py-2 rounded-lg">
                    🏠 Delivering to your hostel room on campus.
                  </p>
                )}

                {/* Free shipping note */}
                {deliveryType === "external" && shippingCost > 0 && (
                  <p className="text-xs text-gray-400">
                    Add {formatNaira(FREE_SHIPPING_THRESHOLD - totalItemPrice)} more
                    for free delivery.
                  </p>
                )}

                <div className="border-t pt-3 flex justify-between font-bold text-gray-800">
                  <span>Total</span>
                  <span>{formatNaira(finalTotal)}</span>
                </div>
              </div>

              {orderItems.length > 0 && (
                <Button
                  onClick={handleContinueToPayment}
                  disabled={isContinuing}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg mt-6 disabled:opacity-70"
                >
                  {isContinuing ? (
                    <span className="flex items-center">
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Loading...
                    </span>
                  ) : (
                    "Continue to Payment"
                  )}
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── ADD EXTERNAL ADDRESS MODAL ── */}
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Add New Address</DialogTitle>
        <DialogContent dividers>
          <FormControl fullWidth margin="normal">
            <InputLabel>Country</InputLabel>
            <MSelect
              label="Country"
              value={addrForm.country?.isoCode || ""}
              onChange={(e) => {
                const country = countryOptions.find(
                  (c) => c.isoCode === e.target.value
                );
                setAddrForm({
                  country,
                  state: null,
                  city: null,
                  street: "",
                  zipCode: "",
                  addressType: addrForm.addressType,
                });
              }}
            >
              {countryOptions.map((c) => (
                <MenuItem key={c.isoCode} value={c.isoCode}>
                  {c.name}
                </MenuItem>
              ))}
            </MSelect>
          </FormControl>

          <FormControl fullWidth margin="normal" disabled={!addrForm.country}>
            <InputLabel>State/Region</InputLabel>
            <MSelect
              label="State/Region"
              value={addrForm.state?.isoCode || ""}
              onChange={(e) => {
                const state = stateOptions.find((s) => s.isoCode === e.target.value);
                setAddrForm((prev) => ({ ...prev, state, city: null }));
              }}
            >
              {stateOptions.map((s) => (
                <MenuItem key={s.isoCode} value={s.isoCode}>
                  {s.name}
                </MenuItem>
              ))}
            </MSelect>
          </FormControl>

          <FormControl fullWidth margin="normal" disabled={!addrForm.state}>
            <InputLabel>City</InputLabel>
            <MSelect
              label="City"
              value={addrForm.city?.name || ""}
              onChange={(e) => {
                const city = cityOptions.find((c) => c.name === e.target.value);
                setAddrForm((prev) => ({ ...prev, city }));
              }}
            >
              {cityOptions.map((c) => (
                <MenuItem key={c.name} value={c.name}>
                  {c.name}
                </MenuItem>
              ))}
            </MSelect>
          </FormControl>

          <TextField
            fullWidth
            margin="normal"
            label="Street *"
            value={addrForm.street}
            onChange={(e) =>
              setAddrForm((prev) => ({ ...prev, street: e.target.value }))
            }
          />
          <TextField
            fullWidth
            margin="normal"
            label="Zip Code *"
            value={addrForm.zipCode}
            onChange={(e) =>
              setAddrForm((prev) => ({ ...prev, zipCode: e.target.value }))
            }
          />

          <FormControl fullWidth margin="normal">
            <InputLabel>Address Type</InputLabel>
            <MSelect
              label="Address Type"
              value={addrForm.addressType}
              onChange={(e) =>
                setAddrForm((prev) => ({ ...prev, addressType: e.target.value }))
              }
            >
              {["Home", "Work", "Other"].map((t) => (
                <MenuItem key={t} value={t}>
                  {t}
                </MenuItem>
              ))}
            </MSelect>
          </FormControl>
        </DialogContent>

        <DialogActions>
          <Button variant="outline" onClick={() => setAddOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={async () => {
              if (
                !addrForm.country ||
                !addrForm.state ||
                !addrForm.city ||
                !addrForm.street.trim() ||
                !addrForm.zipCode.trim()
              ) {
                toast.error("Please fill all the fields!");
                return;
              }
              const addressData = {
                country: addrForm.country.name,
                state: addrForm.state.name,
                city: addrForm.city.name,
                street: addrForm.street.trim(),
                zipCode: addrForm.zipCode.trim(),
                addressType: addrForm.addressType,
              };
              const result = await dispatch(addUserAddress(addressData));
              if (result.type === "user/addUserAddress/fulfilled") {
                handleAddressSelection(addressData);
                toast.success(result.payload?.message || "Address added");
                setAddOpen(false);
                setAddrForm({
                  country: null,
                  state: null,
                  city: null,
                  street: "",
                  zipCode: "",
                  addressType: "Home",
                });
              } else {
                toast.error(result.payload || "Failed to add address");
              }
            }}
          >
            Add Address
          </Button>
        </DialogActions>
      </Dialog>

      <Footer />
    </div>
  );
};

export async function getServerSideProps() {
  const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  try {
    const categoriesRes = await axios.get(`${baseURL}/api/categories`);
    return { props: { categories: categoriesRes?.data?.categories || [] } };
  } catch (error) {
    console.error("Error fetching categories:", error.message);
    return { props: { categories: [] } };
  }
}

export default ShippingAddress;