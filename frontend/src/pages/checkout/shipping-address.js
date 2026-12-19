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
import { styled } from "@mui/system";
import { HiOutlineMinus, HiOutlineTrash, HiPlus } from "react-icons/hi";
import { MdLocationOn, MdApartment } from "react-icons/md";
// Redux slices
import {
  resetCheckout,
  setOrderItems,
  setShippingAddress,
  setPaymentMethod,
} from "@/redux/slices/checkoutSlice";
import { removeItemFromCart, getCartItemKey } from "@/redux/slices/cartSlice";
import { addUserAddress } from "@/redux/slices/userSlice";
// Assets
import fallbackImage from "../../../public/images/fallbackImage.jpg";
import { formatNaira } from "@/utils/format";

// ─────────────────────────────────────────────
//  CONSTANTS
// ─────────────────────────────────────────────
const steps = ["User Login", "Shipping Address", "Payment Method", "Place Order"];

const TAX_AMOUNT = 20000;
const STANDARD_DELIVERY_FEE = 350000;
const PICKUP_FEE = 0;

// ── Even smaller stepper labels on mobile ──
const CustomStepLabel = styled(StepLabel)(({ theme }) => ({
  "& .MuiStepLabel-label": {
    fontSize: "0.5rem",
    fontWeight: "600",
    color: "#9E9E9E",
    [theme.breakpoints.up("sm")]: { fontSize: "0.65rem" },
    [theme.breakpoints.up("md")]: { fontSize: "0.875rem" },
  },
  "& .Mui-active .MuiStepLabel-label": { color: "#E44343" },
  "& .Mui-completed .MuiStepLabel-label": { color: "#4CAF50" },
}));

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

  const [deliveryType, setDeliveryType] = useState("delivery");
  const [pickupForm, setPickupForm] = useState({
    phoneNumber: "",
    instructions: "",
  });
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addrForm, setAddrForm] = useState({
    country: Country.getCountryByCode("NG") || null,
    state: null,
    city: null,
    street: "",
    zipCode: "",
    addressType: "Home",
  });

  const [isMounted, setIsMounted] = useState(false);
  const [isContinuing, setIsContinuing] = useState(false);
  const [feeSettings, setFeeSettings] = useState({
    deliveryFee: STANDARD_DELIVERY_FEE,
    freeThreshold: 5000000,
    serviceFee: TAX_AMOUNT,
  });
  const hasRedirected = useRef(false);

  useEffect(() => {
    axios
      .get("/api/settings/public")
      .then((res) => {
        const df = res?.data?.deliveryFees;
        if (df) {
          setFeeSettings({
            deliveryFee: Number(df.standardDeliveryFee ?? STANDARD_DELIVERY_FEE),
            freeThreshold: Number(df.freeShippingThreshold ?? 5000000),
            serviceFee: Number(df.platformFeeKobo ?? TAX_AMOUNT),
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const storedCartItems = JSON.parse(localStorage.getItem("cartItems")) || [];
    dispatch(setOrderItems(storedCartItems));

    const storedShipping = JSON.parse(localStorage.getItem("shippingAddress")) || null;
    if (storedShipping) {
      if (storedShipping.deliveryType === "pickup") {
        setDeliveryType("pickup");
        setPickupForm({
          phoneNumber: storedShipping.phoneNumber || "",
          instructions: storedShipping.instructions || "",
        });
      } else {
        setDeliveryType("delivery");
        setSelectedAddress(storedShipping);
      }
      dispatch(setShippingAddress(storedShipping));
    }
    setIsMounted(true);
  }, [dispatch]);

  useEffect(() => {
    if (deliveryType === "delivery" && addresses.length > 0 && !selectedAddress) {
      const homeAddress =
        addresses.find((a) => a.addressType === "Home") || addresses[0];
      setSelectedAddress(homeAddress);
      dispatch(setShippingAddress({ ...homeAddress, deliveryType: "delivery" }));
      localStorage.setItem(
        "shippingAddress",
        JSON.stringify({ ...homeAddress, deliveryType: "delivery" })
      );
    }
  }, [deliveryType, addresses, selectedAddress, dispatch]);

  useEffect(() => {
    if (isMounted && orderItems.length === 0 && !hasRedirected.current) {
      hasRedirected.current = true;
      localStorage.removeItem("shippingAddress");
      dispatch(resetCheckout());
      router.push("/");
    }
  }, [orderItems, isMounted, dispatch, router]);

  const handleDeliveryTypeChange = (type) => {
    setDeliveryType(type);
    localStorage.removeItem("shippingAddress");
    dispatch(setShippingAddress(null));
    setSelectedAddress(null);
  };

  const handlePickupFormChange = (field, value) => {
    setPickupForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddressSelection = (address) => {
    const payload = { ...address, deliveryType: "delivery" };
    setSelectedAddress(payload);
    dispatch(setShippingAddress(payload));
    localStorage.setItem("shippingAddress", JSON.stringify(payload));
  };

  const handleContinueToPayment = () => {
    if (deliveryType === "pickup") {
      const phone = (pickupForm.phoneNumber || userInfo?.phoneNumber || "").trim();
      if (!phone) {
        toast.error("Please enter a phone number for pickup coordination.");
        return;
      }
      if (!/^\d{10,11}$/.test(phone.replace(/\s/g, ""))) {
        toast.error("Please enter a valid Nigerian phone number.");
        return;
      }
      const payload = {
        deliveryType: "pickup",
        phoneNumber: phone,
        instructions: pickupForm.instructions.trim(),
        country: "Nigeria",
      };
      dispatch(setShippingAddress(payload));
      localStorage.setItem("shippingAddress", JSON.stringify(payload));
    } else {
      if (!selectedAddress) {
        toast.error("Please select or add a delivery address.");
        return;
      }
      const payload = { ...selectedAddress, deliveryType: "delivery" };
      dispatch(setShippingAddress(payload));
      localStorage.setItem("shippingAddress", JSON.stringify(payload));
    }
    setIsContinuing(true);
    router.push("/checkout/payment-method");
  };

  const handleIncrement = (itemKey) => {
    const updated = orderItems.map((item) =>
      getCartItemKey(item) === itemKey ? { ...item, qty: item.qty + 1 } : item
    );
    dispatch(setOrderItems(updated));
    localStorage.setItem("cartItems", JSON.stringify(updated));
  };

  const handleDecrement = (itemKey) => {
    const updated = orderItems.map((item) =>
      getCartItemKey(item) === itemKey
        ? { ...item, qty: item.qty > 1 ? item.qty - 1 : 1 }
        : item
    );
    dispatch(setOrderItems(updated));
    localStorage.setItem("cartItems", JSON.stringify(updated));
  };

  const handleRemoveItem = (itemKey) => {
    const updated = orderItems.filter((item) => getCartItemKey(item) !== itemKey);
    dispatch(setOrderItems(updated));
    localStorage.setItem("cartItems", JSON.stringify(updated));
    dispatch(removeItemFromCart(itemKey));
    if (updated.length === 0 && isMounted && !hasRedirected.current) {
      hasRedirected.current = true;
      dispatch(resetCheckout());
      setTimeout(() => router.push("/"), 2000);
    }
  };

  const totalItemPrice = orderItems.reduce(
    (acc, item) => acc + (parseFloat(item.price ?? item.discountPrice) || 0) * item.qty,
    0
  );
  const shippingCost =
    deliveryType === "pickup"
      ? PICKUP_FEE
      : feeSettings.freeThreshold > 0 && totalItemPrice >= feeSettings.freeThreshold
        ? 0
        : feeSettings.deliveryFee;
  const finalTotal = totalItemPrice + shippingCost + feeSettings.serviceFee;

  const countryOptions = Country.getAllCountries();
  const stateOptions = addrForm.country
    ? State.getStatesOfCountry(addrForm.country.isoCode)
    : [];
  const cityOptions =
    addrForm.country && addrForm.state
      ? City.getCitiesOfState(addrForm.country.isoCode, addrForm.state.isoCode)
      : [];

  if (!isMounted) return null;

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <Header categories={categories} />

      {/* ── Stepper – extra compact on mobile ── */}
      <div className="flex justify-center py-1.5 md:py-1 sm:py-6 px-2 md:px-1 sm:px-4">
        <Stepper activeStep={1} alternativeLabel className="w-full max-w-2xl">
          {steps.map((label) => (
            <Step key={label}>
              <CustomStepLabel>{label}</CustomStepLabel>
            </Step>
          ))}
        </Stepper>
      </div>

      <div className="container mx-auto px-2 md:px-1 sm:px-4 py-1.5 md:py-1 sm:py-8 flex flex-col lg:flex-row gap-1 sm:gap-6">
        <div className="flex-1 space-y-1 sm:space-y-5">

          {/* ── DELIVERY TYPE TOGGLE – compact ── */}
          <Card className="shadow-md rounded-xl border border-gray-100">
            <CardContent className="p-2 sm:p-5">
              <h3 className="text-sm md:text-xs sm:text-lg md:text-xl font-semibold mb-1 sm:mb-4">
                Delivery Method
              </h3>
              <div className="grid grid-cols-2 gap-1 sm:gap-3">
                <button
                  onClick={() => handleDeliveryTypeChange("delivery")}
                  className={`flex flex-col items-center justify-center gap-0 p-1 sm:p-3 md:p-4 rounded-xl border-2 transition-all ${
                    deliveryType === "delivery"
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-gray-200 bg-white text-gray-600 hover:border-blue-300"
                  }`}
                >
                  <MdLocationOn className="w-5 md:w-4 h-5 md:h-4 sm:w-5 sm:h-6 md:w-7 md:h-7" />
                  <span className="font-semibold text-[8px] sm:text-xs md:text-sm text-center leading-tight">
                    Home / Office Delivery
                  </span>
                  <span className="text-[7px] sm:text-[10px] md:text-xs text-gray-500 text-center">
                    {feeSettings.freeThreshold > 0 && totalItemPrice >= feeSettings.freeThreshold
                      ? "Free (threshold reached)"
                      : formatNaira(feeSettings.deliveryFee)}
                  </span>
                  {deliveryType === "delivery" && (
                    <span className="text-[6px] sm:text-[10px] bg-blue-600 text-white px-2 md:px-1 sm:px-2 py-0.5 rounded-full">
                      Selected
                    </span>
                  )}
                </button>

                <button
                  onClick={() => handleDeliveryTypeChange("pickup")}
                  className={`flex flex-col items-center justify-center gap-0 p-1 sm:p-3 md:p-4 rounded-xl border-2 transition-all ${
                    deliveryType === "pickup"
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-gray-200 bg-white text-gray-600 hover:border-blue-300"
                  }`}
                >
                  <MdApartment className="w-5 md:w-4 h-5 md:h-4 sm:w-5 sm:h-6 md:w-7 md:h-7" />
                  <span className="font-semibold text-[8px] sm:text-xs md:text-sm text-center leading-tight">
                    Pickup
                  </span>
                  <span className="text-[7px] sm:text-[10px] md:text-xs text-gray-500 text-center">
                    Free
                  </span>
                  {deliveryType === "pickup" && (
                    <span className="text-[6px] sm:text-[10px] bg-blue-600 text-white px-2 md:px-1 sm:px-2 py-0.5 rounded-full">
                      Selected
                    </span>
                  )}
                </button>
              </div>
            </CardContent>
          </Card>

          {/* ── PICKUP CONTACT DETAILS – compact ── */}
          {deliveryType === "pickup" && (
            <Card className="shadow-md rounded-xl border border-gray-100">
              <CardContent className="p-2 sm:p-5">
                <h3 className="text-sm md:text-xs sm:text-lg md:text-xl font-semibold mb-0.5">
                  Pickup Contact Details
                </h3>
                <p className="text-[8px] sm:text-xs md:text-sm text-gray-500 mb-1 sm:mb-4">
                  Arrange collection directly with the seller or dispatch hub.
                </p>

                <TextField
                  fullWidth
                  margin="dense"
                  size="small"
                  label="Phone Number *"
                  placeholder="08012345678"
                  value={pickupForm.phoneNumber}
                  onChange={(e) =>
                    handlePickupFormChange("phoneNumber", e.target.value)
                  }
                  helperText="Seller or rider will call this number when your order is ready."
                  FormHelperTextProps={{ className: "text-[8px] sm:text-xs" }}
                  InputLabelProps={{ className: "text-[10px] sm:text-sm" }}
                  inputProps={{ className: "text-[10px] sm:text-sm" }}
                />

                <TextField
                  fullWidth
                  margin="dense"
                  size="small"
                  label="Pickup Note (Optional)"
                  placeholder="Preferred pickup time or location note"
                  value={pickupForm.instructions}
                  onChange={(e) =>
                    handlePickupFormChange("instructions", e.target.value)
                  }
                  InputLabelProps={{ className: "text-[10px] sm:text-sm" }}
                  inputProps={{ className: "text-[10px] sm:text-sm" }}
                />
              </CardContent>
            </Card>
          )}

          {/* ── DELIVERY ADDRESS – compact ── */}
          {deliveryType === "delivery" && userInfo && (
            <Card className="shadow-md rounded-xl border border-gray-100">
              <CardContent className="p-2 sm:p-5">
                <h3 className="text-sm md:text-xs sm:text-lg md:text-xl font-semibold mb-1">
                  Shipping Address
                </h3>
                <Button
                  variant="outline"
                  size="small"
                  className="mb-2 border-gray-300 text-gray-700 hover:bg-gray-50 text-[9px] sm:text-sm"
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
                  + Add New
                </Button>

                {addresses.length > 1 && (
                  <div className="mb-2">
                    <Typography className="text-gray-700 font-medium text-[9px] sm:text-sm mb-0.5">
                      Select Address
                    </Typography>
                    <MSelect
                      fullWidth
                      size="small"
                      value={selectedAddress?.addressType || ""}
                      onChange={(e) => {
                        const addr = addresses.find(
                          (a) => a.addressType === e.target.value
                        );
                        handleAddressSelection(addr);
                      }}
                      className="text-[10px] sm:text-sm"
                    >
                      {addresses.map((addr) => (
                        <MenuItem key={addr._id} value={addr.addressType} className="text-[10px] sm:text-sm">
                          {addr.addressType} – {addr.street}
                        </MenuItem>
                      ))}
                    </MSelect>
                  </div>
                )}

                {selectedAddress ? (
                  <div className="bg-gray-50 p-2 rounded-lg text-[9px] sm:text-sm">
                    <p className="font-medium">{userInfo?.name}</p>
                    <p className="text-gray-600 text-[8px] sm:text-xs">{userInfo?.email}</p>
                    <p className="text-gray-700 mt-1">
                      {selectedAddress.street}, {selectedAddress.zipCode},{" "}
                      {selectedAddress.city}, {selectedAddress.country}
                    </p>
                    <Button
                      variant="outline"
                      size="small"
                      className="mt-2 border-gray-300 text-[9px] sm:text-xs"
                    >
                      Edit
                    </Button>
                  </div>
                ) : (
                  <Typography className="text-gray-500 text-[9px] sm:text-sm">
                    No saved addresses. Click <b>Add New</b> to enter one.
                  </Typography>
                )}
              </CardContent>
            </Card>
          )}

          {/* ── ORDER ITEMS – strictly one line on mobile ── */}
          {orderItems.length > 0 ? (
            <Card className="shadow-md rounded-xl border border-gray-100">
              <CardContent className="p-2 sm:p-5">
                <h3 className="text-sm md:text-xs sm:text-lg md:text-xl font-semibold mb-2">
                  Order Items
                </h3>
                {/* Header – visible only on md+ */}
                <div className="hidden md:grid grid-cols-4 gap-3 pb-1 border-b text-gray-500 text-[9px] font-medium">
                  <span>Item</span>
                  <span className="text-center">Qty</span>
                  <span className="text-right">Price</span>
                  <span className="text-right">Action</span>
                </div>

                {orderItems.map((item) => {
                  const itemKey = getCartItemKey(item);
                  const isDeal = Boolean(item.saleStart || item.saleEnd || item.isSale);
                  return (
                  <div
                    key={itemKey}
                    className="flex items-center gap-0.5 py-2 border-b last:border-0 overflow-hidden flex-nowrap md:grid md:grid-cols-4 md:gap-3 md:py-3"
                  >
                    {/* Image – fixed size, never shrinks */}
                    <Link href={isDeal ? `/deals/${item._id}` : `/product/${item._id}`} passHref>
                      <div className="relative w-8 h-8 sm:w-14 sm:h-16 bg-gray-100 rounded-md overflow-hidden flex-shrink-0">
                        <Image
                          src={item.images?.[0]?.url || fallbackImage}
                          alt={item.name}
                          fill
                          className="object-contain p-0.5"
                          sizes="(max-width: 640px) 32px, 64px"
                        />
                      </div>
                    </Link>

                    {/* Name – shrinks, truncates with ellipsis */}
                    <span className="flex-1 min-w-0 truncate text-[8px] sm:text-xs md:text-sm font-medium md:line-clamp-2">
                      {item.name}
                    </span>

                    {/* Quantity controls – fixed width, no shrink */}
                    <div className="flex items-center gap-0.5 flex-shrink-0 md:justify-center">
                      <button
                        onClick={() => item.qty > 1 && handleDecrement(itemKey)}
                        disabled={item.qty <= 1}
                        className="w-5 md:w-4 h-5 md:h-4 sm:w-7 sm:h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center disabled:opacity-50 transition text-[8px]"
                      >
                        <HiOutlineMinus size={8} className="sm:text-sm" />
                      </button>
                      <span className="w-5 md:w-4 sm:w-8 text-center text-[8px] sm:text-sm font-medium">
                        {item.qty}
                      </span>
                      <button
                        onClick={() => handleIncrement(itemKey)}
                        className="w-5 md:w-4 h-5 md:h-4 sm:w-7 sm:h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition text-[8px]"
                      >
                        <HiPlus size={8} className="sm:text-sm" />
                      </button>
                    </div>

                    {/* Price – fixed width, no shrink, right-aligned */}
                    <span className="flex-shrink-0 text-right text-[8px] sm:text-sm font-semibold text-gray-800 whitespace-nowrap">
                      {formatNaira(
                        (parseFloat(item.price ?? item.discountPrice) || 0) * item.qty
                      )}
                    </span>

                    {/* Delete – fixed width, no shrink */}
                    <button
                      onClick={() => handleRemoveItem(itemKey)}
                      className="flex-shrink-0 text-red-500 hover:text-red-700 ml-0.5"
                    >
                      <HiOutlineTrash size={12} className="sm:text-lg" />
                    </button>
                  </div>
                  );
                })}
              </CardContent>
            </Card>
          ) : (
            <div className="text-center py-4">
              <p className="text-gray-500 text-sm md:text-xs sm:text-sm">Your cart is empty.</p>
              <Link href="/">
                <Button className="mt-2 bg-blue-600 hover:bg-blue-700 text-white text-[10px] sm:text-sm">
                  Continue Shopping
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* ── ORDER SUMMARY – compact ── */}
        <div className="w-full lg:w-1/3">
          <Card className="shadow-md rounded-xl border border-gray-100 sticky top-24">
            <CardContent className="p-2 sm:p-5">
              <h3 className="text-sm md:text-xs sm:text-lg md:text-xl font-semibold mb-2">
                Order Summary
              </h3>
              <div className="space-y-1 text-[9px] sm:text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Items</span>
                  <span>{formatNaira(totalItemPrice)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>
                    {deliveryType === "pickup" ? "Pickup" : "Nationwide Delivery"}
                  </span>
                  <span>
                    {shippingCost === 0
                      ? "Free"
                      : formatNaira(shippingCost)}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Service Fee</span>
                  <span>{formatNaira(feeSettings.serviceFee)}</span>
                </div>

                <div className="border-t pt-1 flex justify-between font-bold text-gray-800">
                  <span>Total</span>
                  <span>{formatNaira(finalTotal)}</span>
                </div>
              </div>

              {orderItems.length > 0 && (
                <Button
                  onClick={handleContinueToPayment}
                  disabled={isContinuing}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-1.5 md:py-1 sm:py-2 rounded-lg mt-2 disabled:opacity-70 text-[10px] sm:text-sm"
                >
                  {isContinuing ? (
                    <span className="flex items-center justify-center">
                      <svg className="animate-spin -ml-1 mr-1 h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 sm:h-4 sm:w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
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

      {/* ── ADD EXTERNAL ADDRESS MODAL – responsive ── */}
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle className="text-sm sm:text-base">Add New Address</DialogTitle>
        <DialogContent dividers className="p-2 sm:p-5">
          <FormControl fullWidth margin="dense" size="small">
            <InputLabel className="text-[10px] sm:text-sm">Country</InputLabel>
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
              size="small"
              className="text-[10px] sm:text-sm"
            >
              {countryOptions.map((c) => (
                <MenuItem key={c.isoCode} value={c.isoCode} className="text-[10px] sm:text-sm">
                  {c.name}
                </MenuItem>
              ))}
            </MSelect>
          </FormControl>

          <FormControl fullWidth margin="dense" size="small" disabled={!addrForm.country}>
            <InputLabel className="text-[10px] sm:text-sm">State/Region</InputLabel>
            <MSelect
              label="State/Region"
              value={addrForm.state?.isoCode || ""}
              onChange={(e) => {
                const state = stateOptions.find((s) => s.isoCode === e.target.value);
                setAddrForm((prev) => ({ ...prev, state, city: null }));
              }}
              size="small"
              className="text-[10px] sm:text-sm"
            >
              {stateOptions.map((s) => (
                <MenuItem key={s.isoCode} value={s.isoCode} className="text-[10px] sm:text-sm">
                  {s.name}
                </MenuItem>
              ))}
            </MSelect>
          </FormControl>

          <FormControl fullWidth margin="dense" size="small" disabled={!addrForm.state}>
            <InputLabel className="text-[10px] sm:text-sm">City</InputLabel>
            <MSelect
              label="City"
              value={addrForm.city?.name || ""}
              onChange={(e) => {
                const city = cityOptions.find((c) => c.name === e.target.value);
                setAddrForm((prev) => ({ ...prev, city }));
              }}
              size="small"
              className="text-[10px] sm:text-sm"
            >
              {cityOptions.map((c) => (
                <MenuItem key={c.name} value={c.name} className="text-[10px] sm:text-sm">
                  {c.name}
                </MenuItem>
              ))}
            </MSelect>
          </FormControl>

          <TextField
            fullWidth
            margin="dense"
            size="small"
            label="Street *"
            value={addrForm.street}
            onChange={(e) =>
              setAddrForm((prev) => ({ ...prev, street: e.target.value }))
            }
            InputLabelProps={{ className: "text-[10px] sm:text-sm" }}
            inputProps={{ className: "text-[10px] sm:text-sm" }}
          />
          <TextField
            fullWidth
            margin="dense"
            size="small"
            label="Postal / Zip Code (Optional)"
            value={addrForm.zipCode}
            onChange={(e) =>
              setAddrForm((prev) => ({ ...prev, zipCode: e.target.value }))
            }
            InputLabelProps={{ className: "text-[10px] sm:text-sm" }}
            inputProps={{ className: "text-[10px] sm:text-sm" }}
          />

          <FormControl fullWidth margin="dense" size="small">
            <InputLabel className="text-[10px] sm:text-sm">Address Type</InputLabel>
            <MSelect
              label="Address Type"
              value={addrForm.addressType}
              onChange={(e) =>
                setAddrForm((prev) => ({ ...prev, addressType: e.target.value }))
              }
              size="small"
              className="text-[10px] sm:text-sm"
            >
              {["Home", "Work", "Other"].map((t) => (
                <MenuItem key={t} value={t} className="text-[10px] sm:text-sm">
                  {t}
                </MenuItem>
              ))}
            </MSelect>
          </FormControl>
        </DialogContent>

        <DialogActions className="p-2 sm:p-5">
          <Button variant="outline" onClick={() => setAddOpen(false)} className="text-[10px] sm:text-sm">
            Cancel
          </Button>
          <Button
            onClick={async () => {
              if (
                !addrForm.country ||
                !addrForm.state ||
                !addrForm.city ||
                !addrForm.street.trim()
              ) {
                toast.error("Please fill country, state, city, and street!");
                return;
              }
              const addressData = {
                deliveryType: "delivery",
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
                  country: Country.getCountryByCode("NG") || null,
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
            className="text-[10px] sm:text-sm"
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
  try {
    const categoriesRes = await axios.get(`/api/categories`);
    return { props: { categories: categoriesRes?.data?.categories || [] } };
  } catch (error) {
    console.error("Error fetching categories:", error.message);
    return { props: { categories: [] } };
  }
}

export default ShippingAddress;
