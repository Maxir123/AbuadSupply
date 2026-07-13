import Image from "next/image";
import Link from "next/link";
import axios from "@/utils/axiosInstance";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useDispatch, useSelector } from "react-redux";
import { Card, CardContent } from "@/components/ui/card";
import { Stepper, Step, StepLabel } from "@mui/material";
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
import { removeItemFromCart } from "@/redux/slices/cartSlice";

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

const CAMPUS_DELIVERY_FEE = 1000;
const OFF_CAMPUS_DELIVERY_FEE = 5000;

const steps = ["User Login", "Shipping Address", "Payment Method", "Place Order"];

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
      shippingAddress?.deliveryType === "campus"
        ? CAMPUS_DELIVERY_FEE
        : OFF_CAMPUS_DELIVERY_FEE;

    setTotalItemPrice(newTotalItemPrice);
    setShippingCost(newShippingCost);
    setFinalTotal(newTotalItemPrice + newShippingCost);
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
      ? shippingAddress.deliveryType === "campus"
        ? {
            deliveryType: "campus",
            fullName: userInfo?.name,
            hostelName: shippingAddress.hostelName,
            roomNumber: shippingAddress.roomNumber,
            phoneNumber: shippingAddress.phoneNumber,
          }
        : {
            deliveryType: "external",
            fullName: userInfo?.name,
            address: shippingAddress.street,
            city: shippingAddress.city,
            postalCode: shippingAddress.zipCode,
            country: shippingAddress.country || "Nigeria",
          }
      : null,
    totalPrice: finalTotal,
    status: "processing",
    paymentInfo: {
      method: paymentMethod || "Cash on Delivery",
      status: "Pending",
    },
  });

  const createOrderAndRedirect = async () => {
    const orderData = buildOrderData();

    try {
      await dispatch(createOrder(orderData)).unwrap();
      toast.success("Order placed successfully!");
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
      
      // 1. Create order first so we have an order ID to pass to Paystack
      const res = await dispatch(createOrder(orderData)).unwrap();
      const createdOrder = res.orders[0];

      // 2. Initialize Paystack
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
          dispatch(resetCheckout());
          router.push("/order-success");
        },
        onCancel: () => {
          toast.info("Payment cancelled. Your order has been saved as 'Pending'.");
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
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Header categories={categories} />

      <div className="flex justify-center py-6 px-4">
        <Stepper activeStep={3} alternativeLabel className="w-full max-w-2xl">
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>
      </div>

      <div className="flex-grow container mx-auto px-4 py-8 flex flex-col lg:flex-row gap-8">
        <div className="flex-1 space-y-6">
          {userInfo && shippingAddress && orderItems.length > 0 && (
            <Card className="shadow-md rounded-xl overflow-hidden border border-gray-100">
              <CardContent className="p-6">
                <h3 className="text-xl font-semibold mb-4">Shipping Address</h3>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="font-medium">{userInfo?.name}</p>
                  <p className="text-gray-600 text-sm">{userInfo?.email}</p>

                  {shippingAddress.deliveryType === "campus" ? (
                    <div className="text-gray-700 mt-2">
                      <p>{shippingAddress.hostelName}</p>
                      <p>Room: {shippingAddress.roomNumber}</p>
                      <p>Phone: {shippingAddress.phoneNumber}</p>
                    </div>
                  ) : (
                    <p className="text-gray-700 mt-2">
                      {shippingAddress?.street}, {shippingAddress?.zipCode},{" "}
                      {shippingAddress?.city}
                    </p>
                  )}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4 border-gray-300"
                  onClick={() => router.push("/checkout/shipping-address")}
                >
                  Edit
                </Button>
              </CardContent>
            </Card>
          )}

          {paymentMethod && orderItems.length > 0 && (
            <Card className="shadow-md rounded-xl overflow-hidden border border-gray-100">
              <CardContent className="p-6">
                <h3 className="text-xl font-semibold mb-4">Payment Method</h3>
                <p className="text-gray-700">{paymentMethod}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4 border-gray-300"
                  onClick={() => router.push("/checkout/payment-method")}
                >
                  Edit
                </Button>
              </CardContent>
            </Card>
          )}

          {orderItems.length > 0 ? (
            <div className="space-y-6">
              {Object.entries(groupedItems).map(([vendorId, group], index) => (
                <Card key={vendorId} className="shadow-md rounded-xl overflow-hidden border border-gray-100">
                  <CardContent className="p-6">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-semibold">
                        Package {index + 1} 
                        <span className="text-sm font-normal text-gray-500 ml-2">sold by {group.vendorName}</span>
                      </h3>
                    </div>

                    <div className="hidden md:grid grid-cols-4 gap-4 pb-3 border-b text-gray-500 text-sm font-medium">
                      <span>Item</span>
                      <span className="text-center">Quantity</span>
                      <span className="text-right">Price</span>
                      <span className="text-right">Action</span>
                    </div>

                    {group.items.map((item) => (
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
                        onClick={() => decrement(item)}
                        className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition"
                      >
                        <HiOutlineMinus size={14} />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">
                        {item.qty}
                      </span>
                      <button
                        onClick={() => increment(item)}
                        className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition"
                      >
                        <HiPlus size={14} />
                      </button>
                    </div>

                    <div className="text-right md:text-right">
                      <span className="font-semibold text-gray-800">
                        {formatNaira(
                          (parseFloat(item.price ?? item.discountPrice) || 0) * item.qty
                        )}
                      </span>
                    </div>

                    <div className="flex justify-end">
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
                        className="text-red-500 hover:text-red-700"
                      >
                        <HiOutlineTrash size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
            ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500">Your cart is empty.</p>
              <Button
                onClick={() => router.push("/product")}
                className="mt-4 bg-blue-600 hover:bg-blue-700 text-white"
              >
                Continue Shopping
              </Button>
            </div>
          )}
        </div>

        <div className="w-full lg:w-1/3">
          <Card className="shadow-md rounded-xl overflow-hidden border border-gray-100 sticky top-24">
            <CardContent className="p-6">
              <h3 className="text-xl font-semibold mb-4">Order Summary</h3>

              <div className="space-y-3">
                <div className="flex justify-between text-gray-600">
                  <span>Items</span>
                  <span>{formatNaira(totalItemPrice)}</span>
                </div>

                <div className="flex justify-between text-gray-600">
                  <span>
                    {shippingAddress?.deliveryType === "campus"
                      ? "Campus Delivery"
                      : "Off-Campus Delivery"}
                  </span>
                  <span>{formatNaira(shippingCost)}</span>
                </div>

                <div className="border-t pt-3 flex justify-between font-bold text-gray-800">
                  <span>Total</span>
                  <span>{formatNaira(finalTotal)}</span>
                </div>
              </div>

              <Button
                onClick={handlePlaceOrder}
                disabled={isPlacingOrder}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg mt-6 disabled:opacity-70"
              >
                {isPlacingOrder ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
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
  const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  try {
    const categoriesRes = await axios.get(`${baseURL}/api/categories`);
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