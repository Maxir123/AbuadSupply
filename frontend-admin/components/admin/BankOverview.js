import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import InlineAlert from "@/components/common/InlineAlert";
import { Landmark, Wallet, TrendingUp, CreditCard, CheckCircle, XCircle, ChevronRight, Download, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getFinanceSummary, getWithdrawalRequests, getLedger, approveWithdrawal, rejectWithdrawal } from "@/redux/slices/financeSlice";

const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount);
};

const BankOverview = () => {
  const dispatch = useDispatch();
  const [activeTab, setActiveTab] = useState("payouts"); // 'payouts' or 'transactions'
  const [processingId, setProcessingId] = useState(null);
  const [alert, setAlert] = useState(null);

  const {
    summary,
    withdrawalRequests,
    ledger,
    loading
  } = useSelector((state) => state.finance);

  useEffect(() => {
    dispatch(getFinanceSummary());
    dispatch(getWithdrawalRequests({ page: 1, limit: 50, status: 'all' }));
    dispatch(getLedger({ page: 1, limit: 50, type: 'all' }));
  }, [dispatch]);

  const handleApprove = async (id) => {
    setProcessingId(id);
    try {
      await dispatch(approveWithdrawal(id)).unwrap();
      setAlert({ type: "success", message: "Withdrawal approved and transfer initiated." });
      dispatch(getFinanceSummary());
    } catch (err) {
      setAlert({ type: "error", message: err || "Failed to approve withdrawal" });
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id) => {
    const reason = window.prompt("Reason for rejection:");
    if (!reason) return;
    setProcessingId(id);
    try {
      await dispatch(rejectWithdrawal({ id, reason })).unwrap();
      setAlert({ type: "success", message: "Withdrawal rejected." });
      dispatch(getFinanceSummary());
    } catch (err) {
      setAlert({ type: "error", message: err || "Failed to reject withdrawal" });
    } finally {
      setProcessingId(null);
    }
  };


  return (
    <div className="p-1 sm:p-2 md:p-3 bg-gray-50 min-h-screen space-y-3">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-white rounded-xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
            <Landmark className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <h1 className="text-base font-bold text-gray-800">Payments & Finance</h1>
            <p className="text-xs text-muted-foreground">Track platform commissions and vendor payouts</p>
          </div>
        </div>
        <Button variant="outline" size="sm" className="h-8 text-xs gap-1">
          <Download className="w-3.5 h-3.5" /> Export Report
        </Button>
      </div>

      <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3">
        <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-center">
          <div className="flex items-center gap-1.5 text-muted-foreground mb-1.5">
            <Wallet className="h-3.5 w-3.5" />
            <span className="text-[10px] sm:text-xs uppercase font-bold tracking-wider">Total Revenue</span>
          </div>
          <p className="font-bold text-lg sm:text-xl text-gray-900">{formatNaira(summary?.totalRevenue || 0)}</p>
        </div>
        
        <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-50 rounded-bl-full -mr-8 -mt-8 z-0"></div>
          <div className="relative z-10">
            <div className="flex items-center gap-1.5 text-emerald-600 mb-1.5">
              <TrendingUp className="h-3.5 w-3.5" />
              <span className="text-[10px] sm:text-xs uppercase font-bold tracking-wider">Platform Commission</span>
            </div>
            <p className="font-bold text-lg sm:text-xl text-emerald-600">{formatNaira(summary?.availablePlatformBalance || 0)}</p>
          </div>
        </div>

        <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-center">
          <div className="flex items-center gap-1.5 text-orange-600 mb-1.5">
            <CreditCard className="h-3.5 w-3.5" />
            <span className="text-[10px] sm:text-xs uppercase font-bold tracking-wider">Pending Payouts</span>
          </div>
          <p className="font-bold text-lg sm:text-xl text-orange-600">{formatNaira(summary?.pendingPayouts || 0)}</p>
        </div>

        <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-center">
          <div className="flex items-center gap-1.5 text-blue-600 mb-1.5">
            <Landmark className="h-3.5 w-3.5" />
            <span className="text-[10px] sm:text-xs uppercase font-bold tracking-wider">Available Balance</span>
          </div>
          <p className="font-bold text-lg sm:text-xl text-blue-600">{formatNaira(summary?.availablePlatformBalance || 0)}</p>
        </div>
      </div>

      {/* ── Main Content Area ── */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Tabs */}
        <div className="flex border-b border-gray-100">
          <button 
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${activeTab === 'payouts' ? 'border-emerald-600 text-emerald-600 bg-emerald-50/50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
            onClick={() => setActiveTab('payouts')}
          >
            Vendor Payout Requests
          </button>
          <button 
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${activeTab === 'transactions' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
            onClick={() => setActiveTab('transactions')}
          >
            Platform Transactions
          </button>
        </div>

        <div className="p-0">
          {activeTab === 'payouts' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-gray-50/80 border-b border-gray-100 text-xs uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Request ID</th>
                    <th className="px-4 py-3 font-semibold">Vendor</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Bank Details</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {withdrawalRequests?.map((req) => (
                    <tr key={req._id} className="hover:bg-gray-50/50 transition">
                      <td className="px-4 py-3 font-mono text-xs text-gray-500">{req.reference || req._id}</td>
                      <td className="px-4 py-3 font-medium text-gray-900">{req.vendorId?.name || "Unknown"}</td>
                      <td className="px-4 py-3 font-bold text-gray-900">{formatNaira(req.amount)}</td>
                      <td className="px-4 py-3 text-xs text-gray-600">{req.bankAccountDetails?.bankName} - {req.bankAccountDetails?.accountNumber}</td>
                      <td className="px-4 py-3">
                        <Badge variant={req.status === 'approved' || req.status === 'paid' ? 'default' : 'secondary'} className={req.status === 'pending' ? 'bg-orange-100 text-orange-800 hover:bg-orange-100 border-orange-200' : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-emerald-200'}>
                          {req.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {req.status === 'pending' ? (
                          <div className="flex justify-end gap-1">
                            <Button disabled={processingId === req._id} onClick={() => handleApprove(req._id)} size="sm" variant="outline" className="h-7 text-xs bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 hover:text-emerald-800">
                              {processingId === req._id ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <CheckCircle className="w-3 h-3 mr-1" />} Approve
                            </Button>
                            <Button disabled={processingId === req._id} onClick={() => handleReject(req._id)} size="sm" variant="outline" className="h-7 text-xs bg-red-50 text-red-700 border-red-200 hover:bg-red-100 hover:text-red-800">
                              {processingId === req._id ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <XCircle className="w-3 h-3 mr-1" />} Reject
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400 italic">Processed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'transactions' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-gray-50/80 border-b border-gray-100 text-xs uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Trx ID</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Description</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                    <th className="px-4 py-3 font-semibold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {ledger?.map((trx) => (
                    <tr key={trx._id} className="hover:bg-gray-50/50 transition">
                      <td className="px-4 py-3 font-mono text-xs text-gray-500">{trx._id}</td>
                      <td className="px-4 py-3 text-xs text-gray-500">{new Date(trx.createdAt).toLocaleString()}</td>
                      <td className="px-4 py-3 text-gray-700">{trx.description}</td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className="text-[10px] uppercase">
                          {trx.type}
                        </Badge>
                      </td>
                      <td className={`px-4 py-3 font-bold text-right ${trx.amount > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                        {trx.amount > 0 ? '+' : ''}{formatNaira(trx.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BankOverview;
