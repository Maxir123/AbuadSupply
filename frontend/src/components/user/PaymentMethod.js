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
  const { userInfo } = useSelector((s) => s.user);
  const [isClient, setIsClient] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [card, setCard] = useState({ cardHolderName: "", cardNumber: "", expiryDate: "", cvv: "" });

  useEffect(() => setIsClient(true), []);

  const handleChange = (e) => setCard({ ...card, [e.target.name]: e.target.value });

  const handleAdd = async () => {
    const res = await dispatch(addPaymentMethod(card));
    if (res.type === "user/addPaymentMethod/fulfilled") {
      toast.success(res.payload.message);
      setCard({ cardHolderName: "", cardNumber: "", expiryDate: "", cvv: "" });
      setShowForm(false);
    } else toast.error(res.payload);
  };

  const handleDelete = async () => {
    const res = await dispatch(deletePaymentMethod());
    toast[res.type === "user/deletePaymentMethod/fulfilled" ? "success" : "error"](
      res.payload?.message || "Failed"
    );
  };

  return (
    <div className="w-full bg-gray-50/50 min-h-screen py-1.5 md:py-1 sm:py-3 md:py-4 lg:py-6 px-2 md:px-1 sm:px-3 md:px-4 lg:px-6">
      <div className="max-w-4xl sm:max-w-5xl md:max-w-6xl mx-auto">
        {/* ── Header ── */}
        <div className="flex items-center justify-between gap-1.5 sm:gap-2 md:gap-3 mb-2 sm:mb-3 md:mb-4 lg:mb-5">
          <div className="flex items-center gap-1 sm:gap-2 md:gap-3">
            <CreditCard className="h-5 md:h-4 md:h-3.5 w-5 md:w-4 md:w-3.5 sm:h-4 sm:w-4 md:h-5 md:w-5 lg:h-6 lg:w-6 text-blue-600" />
            <h1 className="text-sm md:text-xs sm:text-sm md:text-base lg:text-lg font-bold text-gray-900">Payment</h1>
          </div>
          <Button
            onClick={() => setShowForm(!showForm)}
            variant={showForm ? "outline" : "default"}
            className="h-6 sm:h-7 md:h-8 lg:h-9 text-[8px] sm:text-[10px] md:text-xs lg:text-sm px-2 sm:px-3 md:px-4 rounded-lg"
          >
            {showForm ? "✕" : "+ Add"}
          </Button>
        </div>

        {/* ── Add Card Form ── */}
        {showForm && (
          <Card className="mb-2 sm:mb-3 md:mb-4 shadow-sm border-gray-200">
            <CardContent className="p-2 sm:p-3 md:p-4 lg:p-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-2 md:gap-3 lg:gap-4">
                <div className="space-y-0.5 sm:space-y-1">
                  <Label className="text-[8px] sm:text-[10px] md:text-xs lg:text-sm font-medium text-gray-600">Holder Name</Label>
                  <Input
                    name="cardHolderName"
                    value={card.cardHolderName}
                    onChange={handleChange}
                    className="h-7 sm:h-8 md:h-9 lg:h-10 text-[9px] sm:text-[10px] md:text-xs lg:text-sm bg-gray-50/50 rounded-lg px-2 sm:px-3 md:px-4"
                    placeholder="John Doe"
                  />
                </div>
                <div className="space-y-0.5 sm:space-y-1">
                  <Label className="text-[8px] sm:text-[10px] md:text-xs lg:text-sm font-medium text-gray-600">Card Number</Label>
                  <Input
                    name="cardNumber"
                    value={card.cardNumber}
                    onChange={handleChange}
                    className="h-7 sm:h-8 md:h-9 lg:h-10 text-[9px] sm:text-[10px] md:text-xs lg:text-sm bg-gray-50/50 rounded-lg px-2 sm:px-3 md:px-4"
                    placeholder="1234 5678 9012 3456"
                  />
                </div>
                <div className="space-y-0.5 sm:space-y-1">
                  <Label className="text-[8px] sm:text-[10px] md:text-xs lg:text-sm font-medium text-gray-600">Expiry</Label>
                  <Input
                    name="expiryDate"
                    value={card.expiryDate}
                    onChange={handleChange}
                    className="h-7 sm:h-8 md:h-9 lg:h-10 text-[9px] sm:text-[10px] md:text-xs lg:text-sm bg-gray-50/50 rounded-lg px-2 sm:px-3 md:px-4"
                    placeholder="MM/YY"
                  />
                </div>
                <div className="space-y-0.5 sm:space-y-1">
                  <Label className="text-[8px] sm:text-[10px] md:text-xs lg:text-sm font-medium text-gray-600">CVV</Label>
                  <Input
                    name="cvv"
                    type="password"
                    value={card.cvv}
                    onChange={handleChange}
                    className="h-7 sm:h-8 md:h-9 lg:h-10 text-[9px] sm:text-[10px] md:text-xs lg:text-sm bg-gray-50/50 rounded-lg px-2 sm:px-3 md:px-4"
                    placeholder="•••"
                  />
                </div>
              </div>
              <Button
                onClick={handleAdd}
                className="w-full mt-1.5 sm:mt-2 md:mt-3 h-7 sm:h-8 md:h-9 lg:h-10 text-[9px] sm:text-[10px] md:text-xs lg:text-sm rounded-lg bg-blue-600 hover:bg-blue-700"
              >
                Save Card
              </Button>
            </CardContent>
          </Card>
        )}

        {/* ── Saved Card ── */}
        {isClient && userInfo?.paymentMethod?.cardNumber ? (
          <Card className="shadow-sm border-gray-200 overflow-hidden">
            <CardContent className="p-2 sm:p-3 md:p-4 lg:p-5 flex items-center justify-between gap-2 sm:gap-3 md:gap-4">
              <div className="flex items-center gap-2 sm:gap-3 md:gap-4">
                <div className="w-10 h-6 sm:w-12 sm:h-7 md:w-14 md:h-8 bg-white border border-gray-200 rounded flex items-center justify-center">
                  <Image src="/images/visa.png" alt="Visa" width={30} height={18} className="sm:w-10 sm:h-6 md:w-12 md:h-8 object-contain" />
                </div>
                <div>
                  <p className="text-[10px] sm:text-xs md:text-sm lg:text-base font-medium text-gray-900 leading-tight">
                    {userInfo.paymentMethod.cardHolderName}
                  </p>
                  <p className="text-[8px] sm:text-[10px] md:text-xs lg:text-sm text-gray-400 font-mono">
                    •••• {userInfo.paymentMethod.cardNumber.slice(-4)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 sm:gap-3 md:gap-4">
                <span className="text-[8px] sm:text-[10px] md:text-xs lg:text-sm text-gray-400 hidden sm:inline">
                  Exp {userInfo.paymentMethod.expiryDate}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleDelete}
                  className="h-6 w-6 sm:h-7 sm:w-7 md:h-8 md:w-8 lg:h-9 lg:w-9 rounded-full text-red-400 hover:text-red-600 hover:bg-red-50 p-0"
                >
                  <Trash2 className="h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 sm:h-3.5 sm:w-3.5 lg:h-5 lg:w-5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="shadow-sm border-gray-200 border-dashed bg-transparent">
            <CardContent className="p-4 sm:p-5 md:p-6 lg:p-8 text-center">
              <CreditCard className="h-8 w-8 sm:h-10 sm:w-10 md:h-12 md:w-12 lg:h-16 lg:w-16 text-gray-300 mx-auto mb-1 sm:mb-2" />
              <p className="text-[10px] sm:text-xs md:text-sm lg:text-base font-medium text-gray-600">No cards</p>
              <p className="text-[8px] sm:text-[10px] md:text-xs lg:text-sm text-gray-400">Add a card to pay faster.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default PaymentMethod;