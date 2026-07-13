import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { formatNaira } from "@/utils/format";

// Shadcn UI components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// Icons
import { Wallet, Send, Loader2 } from "lucide-react";

// Mock data
const mockWithdrawals = [
  { id: 1, amount: 50000, createdAt: "2022-10-12T10:00:00Z", status: "denied" },
  { id: 2, amount: 60000, createdAt: "2022-10-12T11:30:00Z", status: "approved" },
  { id: 3, amount: 50000, createdAt: "2022-10-12T14:15:00Z", status: "pending" },
];

const VendorWithdraw = () => {
  const dispatch = useDispatch();

  const { vendorInfo } = useSelector((state) => state.vendors);
  const withdrawals = useSelector((state) => state.withdrawals?.list) || mockWithdrawals;

  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const withdrawableBalance = vendorInfo?.wallet?.balance || 0;

  const handleAmountChange = (e) => {
    const value = e.target.value;
    if (value === "" || (Number(value) >= 0 && !isNaN(Number(value)))) {
      setWithdrawAmount(value);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amount = Number(withdrawAmount);

    if (amount <= 0) {
      toast.error("Enter a valid amount.");
      return;
    }

    if (amount > withdrawableBalance) {
      toast.error(`Insufficient balance: ${formatNaira(withdrawableBalance)}`);
      return;
    }

    if (!vendorInfo?.vendorBankInfo?.bankAccountNumber) {
      toast.error("Add your bank details first.");
      return;
    }

    setIsSubmitting(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      toast.success("Withdrawal request submitted!");
      setWithdrawAmount("");
    } catch (error) {
      toast.error("Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    const map = {
      approved: { label: "Approved", className: "text-green-600 border-green-200 bg-green-50" },
      pending: { label: "Pending", className: "text-yellow-600 border-yellow-200 bg-yellow-50" },
      denied: { label: "Denied", className: "text-red-600 border-red-200 bg-red-50" },
    };

    const item = map[status] || { label: status, className: "text-gray-600 border-gray-200 bg-gray-50" };

    return (
      <Badge variant="outline" className={item.className}>
        {item.label}
      </Badge>
    );
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-gray-50 min-h-screen">
      {/* Header Section */}
      <Card className="mb-6 border-gray-100 shadow-sm">
        <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
              <Wallet className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Withdraw Funds</h1>
              <p className="text-sm text-gray-500 mt-1">Request payouts from your available balance</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6">
        {/* Left Column – Withdrawal Request */}
        <div className="md:col-span-5">
          <Card className="border-gray-100 shadow-sm transition-shadow hover:shadow-md">
            <CardHeader className="pb-4">
              <CardTitle className="text-xl font-bold text-gray-900">Request Payout</CardTitle>
            </CardHeader>
            <CardContent>
              {/* Balance Box */}
              <div className="mb-6 p-4 rounded-lg bg-primary/5 flex items-center justify-between flex-wrap gap-2 border border-primary/10">
                <span className="text-sm font-medium text-gray-600">Available Balance</span>
                <span className="text-3xl sm:text-4xl font-bold text-primary">
                  {formatNaira(withdrawableBalance)}
                </span>
              </div>

              {/* Withdrawal Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="amount" className="text-sm font-medium text-gray-700">Amount (₦)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">₦</span>
                    <Input
                      id="amount"
                      type="number"
                      value={withdrawAmount}
                      onChange={handleAmountChange}
                      placeholder="Enter amount"
                      className="pl-8"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full py-6 text-base"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5 mr-2" />
                      Request Withdrawal
                    </>
                  )}
                </Button>
              </form>

              {/* Bank Info Hint */}
              {!vendorInfo?.vendorBankInfo?.bankAccountNumber && (
                <p className="text-red-500 text-xs mt-3">
                  * Add your bank details before requesting a withdrawal.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column – Withdrawal History */}
        <div className="md:col-span-7">
          <Card className="border-gray-100 shadow-sm overflow-hidden">
            <CardHeader className="pb-4">
              <CardTitle className="text-xl font-bold text-gray-900">Withdrawal History</CardTitle>
            </CardHeader>
            <CardContent className="p-0 sm:p-6 sm:pt-0">
              {withdrawals.length === 0 ? (
                <div className="text-center py-12 text-gray-500 text-sm">
                  No withdrawal requests yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Amount</TableHead>
                        <TableHead>Request Time</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {withdrawals.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{formatNaira(item.amount)}</TableCell>
                          <TableCell className="text-gray-500">
                            {new Date(item.createdAt).toLocaleString(undefined, {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </TableCell>
                          <TableCell>{getStatusBadge(item.status)}</TableCell>
                          <TableCell className="text-right">
                            {item.status !== "pending" && (
                              <Button variant="outline" size="sm">
                                Close
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default VendorWithdraw;