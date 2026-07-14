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
    <div className="w-full bg-gray-50/50 min-h-screen py-1 px-1 sm:py-4 sm:px-3">
      <div className="max-w-4xl mx-auto">
        {/* Header – ultra compact */}
        <div className="flex items-center justify-between gap-1.5 mb-2">
          <div className="flex items-center gap-1">
            <CreditCard className="h-3.5 w-3.5 text-blue-600" />
            <h1 className="text-xs font-bold text-gray-900">Payment</h1>
          </div>
          <Button
            onClick={() => setShowForm(!showForm)}
            variant={showForm ? "outline" : "default"}
            className="h-6 text-[8px] px-2 rounded-lg"
          >
            {showForm ? "✕" : "+ Add"}
          </Button>
        </div>

        {/* Add Card Form – compressed */}
        {showForm && (
          <Card className="mb-2 shadow-sm border-gray-200">
            <CardContent className="p-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <div className="space-y-0.5">
                  <Label className="text-[8px] font-medium text-gray-600">Holder Name</Label>
                  <Input
                    name="cardHolderName"
                    value={card.cardHolderName}
                    onChange={handleChange}
                    className="h-7 text-[9px] bg-gray-50/50 rounded-lg px-2"
                    placeholder="John Doe"
                  />
                </div>
                <div className="space-y-0.5">
                  <Label className="text-[8px] font-medium text-gray-600">Card Number</Label>
                  <Input
                    name="cardNumber"
                    value={card.cardNumber}
                    onChange={handleChange}
                    className="h-7 text-[9px] bg-gray-50/50 rounded-lg px-2"
                    placeholder="1234 5678 9012 3456"
                  />
                </div>
                <div className="space-y-0.5">
                  <Label className="text-[8px] font-medium text-gray-600">Expiry</Label>
                  <Input
                    name="expiryDate"
                    value={card.expiryDate}
                    onChange={handleChange}
                    className="h-7 text-[9px] bg-gray-50/50 rounded-lg px-2"
                    placeholder="MM/YY"
                  />
                </div>
                <div className="space-y-0.5">
                  <Label className="text-[8px] font-medium text-gray-600">CVV</Label>
                  <Input
                    name="cvv"
                    type="password"
                    value={card.cvv}
                    onChange={handleChange}
                    className="h-7 text-[9px] bg-gray-50/50 rounded-lg px-2"
                    placeholder="•••"
                  />
                </div>
              </div>
              <Button
                onClick={handleAdd}
                className="w-full mt-1.5 h-7 text-[9px] rounded-lg bg-blue-600 hover:bg-blue-700"
              >
                Save Card
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Saved Card – micro */}
        {isClient && userInfo?.paymentMethod?.cardNumber ? (
          <Card className="shadow-sm border-gray-200 overflow-hidden">
            <CardContent className="p-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-10 h-6 bg-white border border-gray-200 rounded flex items-center justify-center">
                  <Image src="/images/visa.png" alt="Visa" width={30} height={18} className="object-contain" />
                </div>
                <div>
                  <p className="text-[10px] font-medium text-gray-900 leading-tight">{userInfo.paymentMethod.cardHolderName}</p>
                  <p className="text-[8px] text-gray-400 font-mono">
                    •••• {userInfo.paymentMethod.cardNumber.slice(-4)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[8px] text-gray-400 hidden sm:inline">
                  Exp {userInfo.paymentMethod.expiryDate}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleDelete}
                  className="h-6 w-6 rounded-full text-red-400 hover:text-red-600 hover:bg-red-50 p-0"
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="shadow-sm border-gray-200 border-dashed bg-transparent">
            <CardContent className="p-4 text-center">
              <CreditCard className="h-8 w-8 text-gray-300 mx-auto mb-1" />
              <p className="text-[10px] font-medium text-gray-600">No cards</p>
              <p className="text-[8px] text-gray-400">Add a card to pay faster.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default PaymentMethod;