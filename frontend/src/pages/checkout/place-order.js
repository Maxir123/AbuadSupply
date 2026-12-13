import Image from "next/image";
import Link from "next/link";
import axios from "@/utils/axiosInstance";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useDispatch, useSelector } from "react-redux";
import { Card, CardContent } from "@/components/ui/card";
import { Stepper, Step, StepLabel } from "@mui/material";
import { styled } from "@mui/system";
import { toast } from "react-toastify";
import { HiOutlineMinus, HiPlus, HiOutlineTrash } from "react-icons/hi";
import { Button } from "@/components/ui/button";

import {
  resetCheckout,
  setOrderItems,
  setPaymentMethod,
  setShippingAddress,
} from "@/redux/slices/checkoutSlice";
import { createOrder } from "@/redux/slices/orderSlice";
import { removeItemFromCart, clearCart } from "@/redux/slices/cartSlice";

import fallbackImage from "../../../public/images/fallbackImage.jpg";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";

const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount || 0);
};

const STANDARD_DELIVERY_FEE = 3500;
const PICKUP_FEE = 0;
const TAX_AMOUNT = 200;

const steps = ["User Login", "Shipping Address", "Payment Method", "Place Order"];

// ── Even smaller stepper labels on mobile ──
const CustomStepLabel = styled(StepLabel)(({ theme }) => ({
  "& .MuiStepLabel-label": {
    fontSize: "0.5rem",
    fontWeight: "600",
    color: "#9E9E9E",
  },
  "& .Mui-active .MuiStepLabel-label": { color: "#E44343" },
  "& .Mui-completed .MuiStepLabel-label": { color: "#4CAF50" },
  [theme.breakpoints.up("sm")]: {
    "& .MuiStepLabel-label": {
      fontSize: "0.65rem",
    },
  },
  [theme.breakpoints.up("md")]: {
    "& .MuiStepLabel-label": {
      fontSize: "0.875rem",
    },
  },
}));

const PlaceOrder = ({ categories }) => {
  const router = useRouter();
  const dispatch = useDispatch();

  const { userInfo } = useSelector((state) => state.user);
  const { shippingAddress, paymentMethod, orderItems } = useSelector(
    (state) => state.checkout
  );

  const [totalItemPrice, setTotalItemPrice] = useState(0);
  const [shippingCost, setShippingCost] = useState(0);
  const [finalTotal, setFinalTotal] = useState(0);
  const [isMounted, setIsMounted] = useState(false);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    const storedCartItems = JSON.parse(localStorage.getItem("cartItems")) || [];
    const storedShippingAddress =
      JSON.parse(localStorage.getItem("shippingAddress")) || null;
    const storedPaymentMethod = localStorage.getItem("paymentMethod") || "";

    dispatch(setOrderItems(storedCartItems));

    if (storedShippingAddress) {
      dispatch(setShippingAddress(storedShippingAddress));
    }

    if (storedPaymentMethod) {
      dispatch(setPaymentMethod(storedPaymentMethod));
    }
  }, [dispatch]);

  useEffect(() => {
    const newTotalItemPrice = orderItems.reduce(
      (acc, item) =>
        acc + (parseFloat(item.price ?? item.discountPrice) || 0) * (item.qty ?? 1),
      0
    );

    const newShippingCost =
      shippingAddress?.deliveryType === "pickup"
        ? PICKUP_FEE
        : STANDARD_DELIVERY_FEE;

    setTotalItemPrice(newTotalItemPrice);
    setShippingCost(newShippingCost);
    setFinalTotal(newTotalItemPrice + newShippingCost + TAX_AMOUNT);
  }, [orderItems, shippingAddress]);

  const buildOrderData = () => ({
    items:
      orderItems?.map((item) => ({
        productId: item._id,
        name: item.name,
        quantity: item.qty,
        price: parseFloat(item.price ?? item.discountPrice) || 0,
        vendorId: item.vendorId || item?.vendor?._id || item?.shop?._id || item?.shopId,
        image: item.images?.[0]?.url || item.image || "",
      })) || [],
    user: userInfo?._id,
    shippingAddress: shippingAddress
      ? shippingAddress.deliveryType === "pickup"
        ? {
            deliveryType: "pickup",
            fullName: userInfo?.name,
            phoneNumber: shippingAddress.phoneNumber,
            instructions: shippingAddress.instructions,
            country: "Nigeria",
          }
        : {
            deliveryType: shippingAddress.deliveryType || "delivery",
            fullName: userInfo?.name,
            address: shippingAddress.street || shippingAddress.address,
            city: shippingAddress.city,
            state: shippingAddress.state,
            postalCode: shippingAddress.zipCode || shippingAddress.postalCode,
            phoneNumber: shippingAddress.phoneNumber,
            country: shippingAddress.country || "Nigeria",
          }
      : null,
    totalPrice: finalTotal,
    taxAmount: TAX_AMOUNT,
    shippingCost: shippingCost,
    status: "processing",
    paymentInfo: {
      method: paymentMethod || "paystack",
      status: "Pending",
    },
  });

  const createOrderAndRedirect = async () => {
    const orderData = buildOrderData();

    try {
      await dispatch(createOrder(orderData)).unwrap();
      toast.success("Order placed successfully!");
      dispatch(clearCart());
      dispatch(resetCheckout());
      router.push("/order-success");
    } catch (error) {
      const errMsg = typeof error === 'string' ? error : error?.message || 'Unknown error';
      toast.error(`Order failed: ${errMsg}`);
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const handlePaystackPayment = async () => {
    if (!userInfo?.email) {
      toast.error("User email not found. Please log in again.");
      setIsPlacingOrder(false);
      return;
    }

    try {
      const orderData = buildOrderData();
      
      const res = await dispatch(createOrder(orderData)).unwrap();
      const createdOrder = res.orders[0];

      const PaystackPop = (await import("@paystack/inline-js")).default;
      const paystack = new PaystackPop();

      paystack.newTransaction({
        key: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY,
        email: userInfo.email,
        amount: finalTotal * 100,
        currency: "NGN",
        ref: createdOrder.paymentReference || "ORDER_" + Date.now() + "_" + Math.floor(Math.random() * 1000000),
        metadata: {
          orderId: createdOrder._id,
          type: "customer_order"
        },
        onSuccess: async (transaction) => {
          try {
            toast.info("Verifying payment...");
            const axiosInstance = (await import("../../utils/axiosInstance")).default;
            await axiosInstance.post('/api/paystack/verify-order-payment', {
              reference: transaction.reference,
              orderId: createdOrder._id
            });
            toast.success("Payment successful! Redirecting...");
          } catch (err) {
            console.error("Payment verification failed:", err);
            toast.warning("Payment logged, but verification delayed. It will be confirmed shortly.");
          }
          dispatch(clearCart());
          dispatch(resetCheckout());
          router.push("/order-success");
        },
        onCancel: async () => {
          try {
            await axios.put(`/api/orders/${createdOrder._id}/cancel`);
            toast.info("Payment cancelled. Your order has been cancelled.");
          } catch (err) {
            console.error("Failed to cancel order:", err);
            toast.warning("Payment cancelled, but order cancellation failed.");
          }
          router.push("/user/orders");
          setIsPlacingOrder(false);
        },
      });
    } catch (error) {
      const errMsg = typeof error === 'string' ? error : error?.message || 'Unknown error';
      toast.error(`Order creation failed before payment: ${errMsg}`);
      setIsPlacingOrder(false);
    }
  };

  const handlePlaceOrder = () => {
    if (!userInfo) {
      toast.error("Please log in to place order.");
      router.push("/login");
      return;
    }

    if (!shippingAddress) {
      toast.error("Please provide a shipping address.");
      router.push("/checkout/shipping-address");
      return;
    }

    if (!paymentMethod) {
      toast.error("Please select a payment method.");
      router.push("/checkout/payment-method");
      return;
    }

    if (orderItems.length === 0) {
      toast.error("Your cart is empty.");
      return;
    }

    setIsPlacingOrder(true);

    const normalizedMethod = paymentMethod.toLowerCase().trim();

    if (normalizedMethod === "paystack") {
      handlePaystackPayment();
    } else if (
      normalizedMethod === "cash on delivery" ||
      normalizedMethod === "cod"
    ) {
      createOrderAndRedirect();
    } else {
      toast.error(`Invalid payment method: "${paymentMethod}".`);
      setIsPlacingOrder(false);
    }
  };

  const increment = (item) => {
    if (item.stock < item.qty + 1) {
      toast.error("Product stock limited!");
      return;
    }

    const updatedItems = orderItems.map((orderItem) =>
      orderItem._id === item._id ? { ...orderItem, qty: item.qty + 1 } : orderItem
    );

    dispatch(setOrderItems(updatedItems));
    localStorage.setItem("cartItems", JSON.stringify(updatedItems));
  };

  const decrement = (item) => {
    if (item.qty === 1) {
      const updatedItems = orderItems.filter(
        (orderItem) => orderItem._id !== item._id
      );

      dispatch(removeItemFromCart(item._id));
      dispatch(setOrderItems(updatedItems));
      localStorage.setItem("cartItems", JSON.stringify(updatedItems));
      return;
    }

    const updatedItems = orderItems.map((orderItem) =>
      orderItem._id === item._id ? { ...orderItem, qty: item.qty - 1 } : orderItem
    );

    dispatch(setOrderItems(updatedItems));
    localStorage.setItem("cartItems", JSON.stringify(updatedItems));
  };

  const groupedItems = orderItems.reduce((acc, item) => {
    const vId = item.vendorId || item?.vendor?._id || item?.shop?._id || item?.shopId || 'unknown';
    const vName = item.shop?.name || item.vendor?.name || 'Vendor';
    if (!acc[vId]) acc[vId] = { vendorName: vName, items: [] };
    acc[vId].items.push(item);
    return acc;
  }, {});

  if (!isMounted) return null;

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <Header categories={categories} />

      {/* ── Stepper – extra compact on mobile ── */}
      <div className="flex justify-center py-1.5 md:py-1 sm:py-6 px-2 md:px-1 sm:px-4">
        <Stepper activeStep={3} alternativeLabel className="w-full max-w-2xl">
          {steps.map((label) => (
            <Step key={label}>
              <CustomStepLabel>{label}</CustomStepLabel>
            </Step>
          ))}
        </Stepper>
      </div>

      <div className="flex-grow container mx-auto px-2 md:px-1 sm:px-4 py-1.5 md:py-1 sm:py-8 flex flex-col lg:flex-row gap-1 sm:gap-8">
        {/* ── Left column – order items ── */}
        <div className="flex-1 space-y-1 sm:space-y-6">
          {userInfo && shippingAddress && orderItems.length > 0 && (
            <Card className="shadow-md rounded-xl overflow-hidden border border-gray-100">
              <CardContent className="p-2 sm:p-6">
                <h3 className="text-sm md:text-xs sm:text-xl font-semibold mb-1 sm:mb-4">
                  Shipping Address
                </h3>

                <div className="bg-gray-50 p-2 sm:p-4 rounded-lg text-[9px] sm:text-base">
                  <p className="font-medium">{userInfo?.name}</p>
                  <p className="text-gray-600 text-[8px] sm:text-sm">{userInfo?.email}</p>

                  {shippingAddress.deliveryType === "pickup" ? (
                    <div className="text-gray-700 mt-1 text-[9px] sm:text-sm">
                      <p className="font-medium">Pickup Order</p>
                      {shippingAddress.phoneNumber && <p>Phone: {shippingAddress.phoneNumber}</p>}
                      {shippingAddress.instructions && <p>Note: {shippingAddress.instructions}</p>}
                    </div>
                  ) : (
                    <div className="text-gray-700 mt-1 text-[9px] sm:text-sm">
                      <p>
                        {[
                          shippingAddress?.street || shippingAddress?.address,
                          shippingAddress?.city,
                          shippingAddress?.state,
                          shippingAddress?.country,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                      {shippingAddress?.phoneNumber && <p>Phone: {shippingAddress.phoneNumber}</p>}
                    </div>
                  )}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2 sm:mt-4 border-gray-300 text-[9px] sm:text-sm"
                  onClick={() => router.push("/checkout/shipping-address")}
                >
                  Edit
                </Button>
              </CardContent>
            </Card>
          )}

          {paymentMethod && orderItems.length > 0 && (
            <Card className="shadow-md rounded-xl overflow-hidden border border-gray-100">
              <CardContent className="p-2 sm:p-6">
                <h3 className="text-sm md:text-xs sm:text-xl font-semibold mb-1 sm:mb-4">
                  Payment Method
                </h3>
                <p className="text-gray-700 text-[9px] sm:text-base capitalize">{paymentMethod}</p>
              </CardContent>
            </Card>
          )}

          {orderItems.length > 0 ? (
            <div className="space-y-1 sm:space-y-6">
              {Object.entries(groupedItems).map(([vendorId, group], index) => (
                <Card key={vendorId} className="shadow-md rounded-xl overflow-hidden border border-gray-100">
                  <CardContent className="p-2 sm:p-6">
                    <div className="flex justify-between items-center mb-1 sm:mb-4">
                      <h3 className="text-[10px] sm:text-lg font-semibold">
                        Package {index + 1}
                        <span className="text-[8px] sm:text-sm font-normal text-gray-500 ml-1 sm:ml-2">
                          sold by {group.vendorName}
                        </span>
                      </h3>
                    </div>

                    {/* Desktop column headers */}
                    <div className="hidden md:grid grid-cols-4 gap-4 pb-2 border-b text-gray-500 text-[9px] sm:text-sm font-medium">
                      <span>Item</span>
                      <span className="text-center">Quantity</span>
                      <span className="text-right">Price</span>
                      <span className="text-right">Action</span>
                    </div>

                    {group.items.map((item) => (
                      <div
                        key={item._id}
                        className="flex items-center gap-0.5 py-1.5 md:py-1.5 border-b last:border-0 overflow-hidden flex-nowrap md:grid md:grid-cols-4 md:gap-3 md:py-3"
                      >
                        <Link href={`/deals/${item._id}`} passHref>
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

                        <span className="flex-1 min-w-0 truncate text-[8px] sm:text-sm font-medium md:line-clamp-2">
                          {item.name}
                        </span>

                        <div className="flex items-center gap-0.5 flex-shrink-0 md:justify-center">
                          <button
                            onClick={() => decrement(item)}
                            className="w-5 md:w-4 h-5 md:h-4 sm:w-7 sm:h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition text-[8px]"
                          >
                            <HiOutlineMinus size={8} className="sm:text-sm" />
                          </button>
                          <span className="w-5 md:w-4 sm:w-8 text-center text-[8px] sm:text-sm font-medium">
                            {item.qty}
                          </span>
                          <button
                            onClick={() => increment(item)}
                            className="w-5 md:w-4 h-5 md:h-4 sm:w-7 sm:h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition text-[8px]"
                          >
                            <HiPlus size={8} className="sm:text-sm" />
                          </button>
                        </div>

                        <span className="flex-shrink-0 text-right text-[8px] sm:text-sm font-semibold text-gray-800 whitespace-nowrap">
                          {formatNaira(
                            (parseFloat(item.price ?? item.discountPrice) || 0) * item.qty
                          )}
                        </span>

                        <button
                          onClick={() => {
                            const updatedItems = orderItems.filter(
                              (i) => i._id !== item._id
                            );
                            dispatch(removeItemFromCart(item._id));
                            dispatch(setOrderItems(updatedItems));
                            localStorage.setItem(
                              "cartItems",
                              JSON.stringify(updatedItems)
                            );
                          }}
                          className="flex-shrink-0 text-red-500 hover:text-red-700 ml-0.5"
                        >
                          <HiOutlineTrash size={12} className="sm:text-lg" />
                        </button>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500 text-sm md:text-xs sm:text-base">Your cart is empty.</p>
              <Button
                onClick={() => router.push("/product")}
                className="mt-2 sm:mt-4 bg-blue-600 hover:bg-blue-700 text-white text-[10px] sm:text-sm"
              >
                Continue Shopping
              </Button>
            </div>
          )}
        </div>

        {/* ── Right column – order summary ── */}
        <div className="w-full lg:w-1/3">
          <Card className="shadow-md rounded-xl overflow-hidden border border-gray-100 sticky top-24">
            <CardContent className="p-2 sm:p-6">
              <h3 className="text-sm md:text-xs sm:text-xl font-semibold mb-1 sm:mb-4">
                Order Summary
              </h3>

              <div className="space-y-0.5 sm:space-y-3 text-[9px] sm:text-base">
                <div className="flex justify-between text-gray-600">
                  <span>Items</span>
                  <span>{formatNaira(totalItemPrice)}</span>
                </div>

                <div className="flex justify-between text-gray-600">
                  <span>
                    {shippingAddress?.deliveryType === "pickup"
                      ? "Pickup"
                      : "Nationwide Delivery"}
                  </span>
                  <span>{shippingCost === 0 ? "Free" : formatNaira(shippingCost)}</span>
                </div>

                <div className="flex justify-between text-gray-600">
                  <span>Tax</span>
                  <span>{formatNaira(TAX_AMOUNT)}</span>
                </div>

                <div className="border-t pt-0.5 sm:pt-3 flex justify-between font-bold text-gray-800">
                  <span>Total</span>
                  <span>{formatNaira(finalTotal)}</span>
                </div>
              </div>

              <Button
                onClick={handlePlaceOrder}
                disabled={isPlacingOrder}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-1.5 md:py-1 sm:py-2 rounded-lg mt-2 sm:mt-6 disabled:opacity-70 text-[10px] sm:text-base"
              >
                {isPlacingOrder ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-1 h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 sm:h-4 sm:w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Processing...
                  </span>
                ) : (
                  "Place Order"
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export async function getServerSideProps() {
  try {
    const categoriesRes = await axios.get(`/api/categories`);
    return {
      props: {
        categories: categoriesRes?.data?.categories || [],
      },
    };
  } catch (error) {
    console.error("Error fetching categories:", error.message);
    return { props: { categories: [] } };
  }
}

export default PlaceOrder;
