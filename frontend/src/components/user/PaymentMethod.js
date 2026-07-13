import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Trash2, CreditCard } from "lucide-react";
import { toast } from "react-toastify";
import Image from "next/image";

import { addPaymentMethod, deletePaymentMethod } from "@/redux/slices/userSlice";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const PaymentMethod = () => {
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state) => state.user);
  const [isClient, setIsClient] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [cardDetails, setCardDetails] = useState({
    cardHolderName: "",
    cardNumber: "",
    expiryDate: "",
    cvv: "",
  });

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleChange = (e) => {
    setCardDetails({ ...cardDetails, [e.target.name]: e.target.value });
  };

  const handleAddPaymentMethod = async () => {
    try {
      const result = await dispatch(addPaymentMethod(cardDetails));

      if (result.type === "user/addPaymentMethod/fulfilled") {
        toast.success(result.payload.message);
        setCardDetails({
          cardHolderName: "",
          cardNumber: "",
          expiryDate: "",
          cvv: "",
        });
        setShowForm(false);
      } else {
        toast.error(result.payload);
      }
    } catch (error) {
      console.error("Error adding payment method:", error);
      toast.error("Failed to add payment method. Please try again.");
    }
  };

  const handleDeletePaymentMethod = async () => {
    try {
      const result = await dispatch(deletePaymentMethod());

      if (result.type === "user/deletePaymentMethod/fulfilled") {
        toast.success(result.payload.message);
      } else {
        toast.error(result.payload);
      }
    } catch (error) {
      console.error("Error deleting payment method:", error);
      toast.error("Failed to delete payment method. Please try again.");
    }
  };

  return (
    <div className="w-full bg-gray-50/50 min-h-screen py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary/10 rounded-xl">
              <CreditCard className="h-6 w-6 text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Payment Methods</h1>
          </div>
          <Button onClick={() => setShowForm(!showForm)} variant={showForm ? "outline" : "default"}>
            {showForm ? "Cancel" : "Add New Card"}
          </Button>
        </div>

        {showForm && (
          <Card className="mb-6 shadow-sm border-gray-200">
            <CardContent className="p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">Add New Card</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="cardHolderName">Card Holder Name</Label>
                  <Input
                    id="cardHolderName"
                    name="cardHolderName"
                    value={cardDetails.cardHolderName}
                    onChange={handleChange}
                    className="bg-gray-50/50 focus-visible:bg-white h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cardNumber">Card Number</Label>
                  <Input
                    id="cardNumber"
                    name="cardNumber"
                    value={cardDetails.cardNumber}
                    onChange={handleChange}
                    className="bg-gray-50/50 focus-visible:bg-white h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="expiryDate">Expiry Date (MM/YY)</Label>
                  <Input
                    id="expiryDate"
                    name="expiryDate"
                    placeholder="MM/YY"
                    value={cardDetails.expiryDate}
                    onChange={handleChange}
                    className="bg-gray-50/50 focus-visible:bg-white h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cvv">CVV</Label>
                  <Input
                    id="cvv"
                    name="cvv"
                    type="password"
                    value={cardDetails.cvv}
                    onChange={handleChange}
                    className="bg-gray-50/50 focus-visible:bg-white h-11"
                  />
                </div>
                <div className="md:col-span-2 flex justify-end mt-2">
                  <Button onClick={handleAddPaymentMethod} className="px-8 h-11">
                    Save Card
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {isClient && userInfo?.paymentMethod?.cardNumber ? (
          <Card className="shadow-sm border-gray-200 overflow-hidden">
            <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between p-6 gap-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-10 bg-white border border-gray-200 rounded-md flex items-center justify-center p-1">
                  <Image
                    src="/images/visa.png"
                    alt="Visa"
                    width={40}
                    height={25}
                    className="object-contain"
                  />
                </div>
                <div>
                  <p className="font-medium text-gray-900">{userInfo.paymentMethod.cardHolderName}</p>
                  <p className="text-sm text-gray-500 font-mono mt-0.5">
                    **** **** **** {userInfo.paymentMethod.cardNumber.slice(-4)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-6 sm:gap-8 border-t sm:border-t-0 pt-4 sm:pt-0 border-gray-100">
                <div className="text-sm text-gray-600">
                  <span className="text-gray-400 block sm:inline mr-2 text-xs sm:text-sm uppercase tracking-wider">Expires</span>
                  <span className="font-medium text-gray-900">{userInfo.paymentMethod.expiryDate}</span>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={handleDeletePaymentMethod}
                  className="text-red-500 hover:text-red-600 hover:bg-red-50 h-10 w-10 rounded-full"
                >
                  <Trash2 className="h-5 w-5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="shadow-sm border-gray-200 border-dashed bg-transparent">
            <CardContent className="p-10 text-center flex flex-col items-center justify-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-5">
                <CreditCard className="h-8 w-8 text-gray-400" />
              </div>
              <p className="text-gray-600 font-medium text-lg">No saved payment methods</p>
              <p className="text-sm text-gray-500 mt-2">Click &quot;Add New Card&quot; to securely add a payment method.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default PaymentMethod;