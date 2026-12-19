import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { formatNaira, nairaToKobo } from "@/utils/format";
import { requestWithdrawal, getWithdrawals } from "@/redux/slices/vendorSlice";
import Link from "next/link";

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
import { Wallet, Send, Loader2, ArrowUpRight, Clock, DollarSign } from "lucide-react";

const VendorWithdraw = () => {
  const dispatch = useDispatch();

  const { vendorInfo, withdrawals, isLoading } = useSelector((state) => state.vendors);

  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch withdrawals on mount
  useEffect(() => {
    dispatch(getWithdrawals())
      .unwrap()
      .catch((err) => toast.error(err?.message || err || "Failed to load withdrawals."));
  }, [dispatch]);

  const withdrawableBalance = vendorInfo?.wallet?.availableBalance || 0;
  const pendingBalance = vendorInfo?.wallet?.pendingBalance || 0;
  const totalRevenue = vendorInfo?.wallet?.totalRevenue || 0;

  const handleAmountChange = (e) => {
    const value = e.target.value;
    if (value === "" || (Number(value) >= 0 && !isNaN(Number(value)))) {
      setWithdrawAmount(value);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amountNaira = Number(withdrawAmount);
    const amountKobo = nairaToKobo(amountNaira);

    if (amountKobo <= 0) {
      toast.error("Enter a valid amount.");
      return;
    }

    if (amountKobo > withdrawableBalance) {
      toast.error(`Insufficient balance: ${formatNaira(withdrawableBalance)}`);
      return;
    }

    if (!vendorInfo?.vendorBankInfo?.bankAccountNumber) {
      toast.error("Add your bank details first.");
      return;
    }

    setIsSubmitting(true);

    try {
      await dispatch(requestWithdrawal(amountKobo)).unwrap();
      toast.success("Withdrawal request submitted!");
      setWithdrawAmount("");
    } catch (error) {
      toast.error(error || "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    const map = {
      approved: { label: "Approved", className: "text-green-600 border-green-200 bg-green-50" },
      paid: { label: "Paid", className: "text-green-600 border-green-200 bg-green-50" },
      pending: { label: "Pending", className: "text-yellow-600 border-yellow-200 bg-yellow-50" },
      processing: { label: "Processing", className: "text-blue-600 border-blue-200 bg-blue-50" },
      denied: { label: "Denied", className: "text-red-600 border-red-200 bg-red-50" },
      cancelled: { label: "Cancelled", className: "text-red-600 border-red-200 bg-red-50" },
      failed: { label: "Failed", className: "text-red-600 border-red-200 bg-red-50" },
    };

    const item = map[status] || { label: status, className: "text-gray-600 border-gray-200 bg-gray-50" };

    return (
      <Badge
        variant="outline"
        className={`${item.className} text-[7px] sm:text-[10px] md:text-xs px-1.5 sm:px-2 md:px-3 py-0 sm:py-0.5`}
      >
        {item.label}
      </Badge>
    );
  };

  return (
    <div className="p-0.5 sm:p-2 md:p-4 lg:p-6 bg-gray-50 min-h-screen space-y-0.5 sm:space-y-2 md:space-y-4 lg:space-y-6">
      {/* Header */}
      <Card className="border-gray-100 shadow-sm">
        <CardContent className="p-1.5 sm:p-3 md:p-4 lg:p-5 flex items-center gap-1.5 sm:gap-3 md:gap-4">
          <div className="w-5 h-5 sm:w-6 sm:h-6 md:w-8 md:h-8 lg:w-10 lg:h-10 rounded bg-primary/10 flex items-center justify-center">
            <Wallet className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 lg:w-6 lg:h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-[9px] sm:text-sm md:text-lg lg:text-xl font-bold text-gray-900">
              Withdraw Funds
            </h1>
            <p className="text-[7px] sm:text-xs md:text-sm text-gray-400">
              Request payouts from available balance
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Wallet Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 md:gap-4 lg:gap-6">
        <Card className="border-gray-100 shadow-sm bg-blue-50/50">
          <CardContent className="p-3 md:p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] md:text-xs font-medium text-blue-600 mb-1">Total Earnings (Net)</p>
                <h3 className="text-sm md:text-xl font-bold text-gray-900">{formatNaira(totalRevenue)}</h3>
              </div>
              <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-blue-100 flex items-center justify-center">
                <DollarSign className="w-5 md:w-4 h-5 md:h-4 md:w-5 md:h-5 text-blue-600" />
              </div>
            </div>
            <p className="text-[8px] md:text-xs text-gray-500 mt-2">Total amount earned from delivered orders</p>
          </CardContent>
        </Card>

        <Card className="border-gray-100 shadow-sm bg-orange-50/50">
          <CardContent className="p-3 md:p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] md:text-xs font-medium text-orange-600 mb-1">Pending Balance</p>
                <h3 className="text-sm md:text-xl font-bold text-gray-900">{formatNaira(pendingBalance)}</h3>
              </div>
              <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-orange-100 flex items-center justify-center">
                <Clock className="w-5 md:w-4 h-5 md:h-4 md:w-5 md:h-5 text-orange-600" />
              </div>
            </div>
            <p className="text-[8px] md:text-xs text-gray-500 mt-2">Funds in escrow awaiting release</p>
          </CardContent>
        </Card>

        <Card className="border-gray-100 shadow-sm bg-green-50/50">
          <CardContent className="p-3 md:p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] md:text-xs font-medium text-green-600 mb-1">Available to Withdraw</p>
                <h3 className="text-sm md:text-xl font-bold text-gray-900">{formatNaira(withdrawableBalance)}</h3>
              </div>
              <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-green-100 flex items-center justify-center">
                <ArrowUpRight className="w-5 md:w-4 h-5 md:h-4 md:w-5 md:h-5 text-green-600" />
              </div>
            </div>
            <p className="text-[8px] md:text-xs text-gray-500 mt-2">Funds cleared and ready for payout</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-0.5 sm:gap-2 md:gap-4 lg:gap-6">
        {/* Left – Withdrawal Form */}
        <div className="md:col-span-5">
          <Card className="border-gray-100 shadow-sm">
            <CardHeader className="pb-0 p-1.5 sm:p-3 md:p-4 lg:p-5">
              <CardTitle className="text-[9px] sm:text-sm md:text-lg font-bold text-gray-900">
                Request Payout
              </CardTitle>
            </CardHeader>
            <CardContent className="p-1.5 sm:p-3 md:p-4 lg:p-5 pt-0 sm:pt-1 md:pt-2 space-y-1.5 sm:space-y-3 md:space-y-4">
              {/* Balance */}
              <div className="p-1 sm:p-2 md:p-3 rounded bg-primary/5 flex items-center justify-between border border-primary/10">
                <span className="text-[7px] sm:text-xs md:text-sm font-medium text-gray-500">
                  Balance
                </span>
                <span className="text-sm md:text-xs sm:text-sm md:text-lg font-bold text-primary">
                  {formatNaira(withdrawableBalance)}
                </span>
              </div>

              <form onSubmit={handleSubmit} className="space-y-1 sm:space-y-2 md:space-y-3">
                <div className="space-y-0.5 sm:space-y-1">
                  <label htmlFor="amount" className="text-[7px] sm:text-xs md:text-sm font-medium text-gray-600">
                    Amount (₦)
                  </label>
                  <div className="relative">
                    <span className="absolute left-1.5 sm:left-2 md:left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[7px] sm:text-xs md:text-sm">
                      ₦
                    </span>
                    <Input
                      id="amount"
                      type="number"
                      value={withdrawAmount}
                      onChange={handleAmountChange}
                      placeholder="Enter amount"
                      className="pl-4 sm:pl-5 md:pl-6 h-6 sm:h-8 md:h-10 text-[8px] sm:text-sm md:text-base px-2 md:px-1.5 sm:px-3 md:px-4 rounded sm:rounded-lg disabled:opacity-50 disabled:bg-gray-100"
                      disabled={!vendorInfo?.vendorBankInfo?.bankAccountNumber}
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full h-6 sm:h-8 md:h-10 text-[8px] sm:text-sm md:text-base bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isSubmitting || !vendorInfo?.vendorBankInfo?.bankAccountNumber}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 mr-0.5 sm:mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 md:w-4 md:w-3 h-5 md:h-4 md:h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 mr-0.5 sm:mr-2" />
                      Request
                    </>
                  )}
                </Button>
              </form>

              {!vendorInfo?.vendorBankInfo?.bankAccountNumber && (
                <div className="mt-2 p-2 sm:p-3 bg-red-50 border border-red-100 rounded-lg flex items-center justify-between">
                  <p className="text-[10px] sm:text-xs md:text-sm text-red-600 font-medium">
                    ⚠️ Bank details missing
                  </p>
                  <Link href="/vendor/bank-info" className="text-[10px] sm:text-xs text-red-700 font-bold hover:underline">
                    Add Now &rarr;
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right – History */}
        <div className="md:col-span-7">
          <Card className="border-gray-100 shadow-sm overflow-hidden">
            <CardHeader className="p-1.5 sm:p-3 md:p-4 lg:p-5 pb-0 sm:pb-1 md:pb-2">
              <CardTitle className="text-[9px] sm:text-sm md:text-lg font-bold text-gray-900">
                History
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {!withdrawals?.length ? (
                <div className="text-center py-4 sm:py-6 md:py-8 text-[8px] sm:text-xs md:text-sm text-gray-400">
                  No requests.
                </div>
              ) : (
                <div className="overflow-x-auto overscroll-x-contain">
                  <Table>
                    <TableHeader className="bg-gray-50">
                      <TableRow>
                        <TableHead className="text-[7px] sm:text-xs md:text-sm font-medium text-gray-500 px-2 md:px-1.5 sm:px-3 md:px-4 py-1.5 md:py-1 sm:py-2 md:py-3">
                          Amount
                        </TableHead>
                        <TableHead className="text-[7px] sm:text-xs md:text-sm font-medium text-gray-500 px-2 md:px-1.5 sm:px-3 md:px-4 py-1.5 md:py-1 sm:py-2 md:py-3">
                          Requested
                        </TableHead>
                        <TableHead className="text-[7px] sm:text-xs md:text-sm font-medium text-gray-500 px-2 md:px-1.5 sm:px-3 md:px-4 py-1.5 md:py-1 sm:py-2 md:py-3">
                          Status
                        </TableHead>
                        <TableHead className="text-[7px] sm:text-xs md:text-sm font-medium text-gray-500 px-2 md:px-1.5 sm:px-3 md:px-4 py-1.5 md:py-1 sm:py-2 md:py-3 text-right">
                          Action
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {withdrawals?.map((item) => (
                        <TableRow key={item._id || item.id} className="hover:bg-gray-50/50">
                          <TableCell className="text-[8px] sm:text-sm md:text-base font-medium px-2 md:px-1.5 sm:px-3 md:px-4 py-1.5 md:py-1 sm:py-2 md:py-3">
                            {formatNaira(item.amount)}
                          </TableCell>
                          <TableCell className="text-[7px] sm:text-xs md:text-sm text-gray-400 px-2 md:px-1.5 sm:px-3 md:px-4 py-1.5 md:py-1 sm:py-2 md:py-3">
                            {new Date(item.createdAt).toLocaleString(undefined, {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </TableCell>
                          <TableCell className="px-2 md:px-1.5 sm:px-3 md:px-4 py-1.5 md:py-1 sm:py-2 md:py-3">
                            {getStatusBadge(item.status)}
                          </TableCell>
                          <TableCell className="px-2 md:px-1.5 sm:px-3 md:px-4 py-1.5 md:py-1 sm:py-2 md:py-3 text-right">
                            {item.status !== "pending" && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-5 sm:h-7 md:h-8 text-[7px] sm:text-xs md:text-sm px-2 md:px-1.5 sm:px-3 md:px-4"
                              >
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
