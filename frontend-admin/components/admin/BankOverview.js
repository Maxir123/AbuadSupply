import React from "react";
import { Landmark, Plus, Pencil, Trash2 } from "lucide-react";

const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount);
};

const mockBankAccounts = [
  {
    id: 1,
    bankName: "First Bank of Nigeria",
    accountHolder: "John Doe",
    accountNumber: "0123456789",
    iban: "NG1234567890",
    swift: "FBNINGLA",
    isDefault: true,
  },
];

const mockTransactions = [
  { id: 1, date: "2025-03-20T10:30:00Z", amount: 50000, status: "completed", description: "Withdrawal approved" },
  { id: 2, date: "2025-03-18T14:20:00Z", amount: 25000, status: "pending", description: "Withdrawal request" },
  { id: 3, date: "2025-03-15T09:45:00Z", amount: 125000, status: "completed", description: "Commission payout" },
];

const BankOverview = () => {
  return (
    <div className="p-0.5 sm:p-1 bg-gray-50 min-h-screen space-y-0.5">
      {/* ── Header – ultra compact ── */}
      <div className="p-1 bg-white rounded border border-gray-100 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1">
          <div className="w-5 h-5 rounded bg-blue-100 flex items-center justify-center">
            <Landmark className="w-3 h-3 text-blue-600" />
          </div>
          <h1 className="text-[9px] font-bold text-gray-800">Bank Overview</h1>
        </div>
        <button className="flex items-center gap-0.5 bg-blue-600 hover:bg-blue-700 text-white px-1.5 py-0.5 rounded text-[7px] font-medium transition-colors">
          <Plus className="w-2.5 h-2.5" />
          Add
        </button>
      </div>

      {/* ── Bank Accounts – micro cards ── */}
      <h2 className="text-[8px] font-semibold text-gray-500 uppercase tracking-wider mt-0.5">Accounts</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0.5 mb-0.5">
        {mockBankAccounts.length === 0 ? (
          <div className="col-span-1 md:col-span-2 p-2 bg-white rounded border border-gray-100 text-center text-[8px] text-gray-400">
            No bank accounts added yet.
          </div>
        ) : (
          mockBankAccounts.map((account) => (
            <div key={account.id} className="p-1.5 bg-white rounded border border-gray-100 relative">
              {account.isDefault && (
                <span className="absolute top-0.5 right-0.5 bg-blue-100 text-blue-700 text-[6px] font-semibold px-1 py-0 rounded-full">
                  Default
                </span>
              )}
              <h3 className="text-[8px] font-bold text-gray-800">{account.bankName}</h3>
              <p className="text-[7px] text-gray-600 leading-tight">
                {account.accountHolder} · {account.accountNumber}
              </p>
              <p className="text-[6px] text-gray-400 leading-tight">
                IBAN: {account.iban} · SWIFT: {account.swift}
              </p>
              <div className="flex gap-0.5 justify-end mt-0.5">
                <button className="flex items-center gap-0.5 px-1 py-0.5 text-[6px] text-blue-600 border border-blue-600 rounded hover:bg-blue-50 transition">
                  <Pencil className="w-2.5 h-2.5" /> Edit
                </button>
                <button className="flex items-center gap-0.5 px-1 py-0.5 text-[6px] text-red-600 border border-red-600 rounded hover:bg-red-50 transition">
                  <Trash2 className="w-2.5 h-2.5" /> Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* ── Recent Transactions – dense table ── */}
      <h2 className="text-[8px] font-semibold text-gray-500 uppercase tracking-wider mt-0.5">Recent Transactions</h2>
      <div className="bg-white border border-gray-100 rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[7px]">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-1.5 py-1 font-semibold text-gray-500">Date</th>
                <th className="px-1.5 py-1 font-semibold text-gray-500">Description</th>
                <th className="px-1.5 py-1 font-semibold text-gray-500">Amount</th>
                <th className="px-1.5 py-1 font-semibold text-gray-500">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {mockTransactions.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50 transition">
                  <td className="px-1.5 py-1 text-gray-600">
                    {new Date(t.date).toLocaleDateString()}
                  </td>
                  <td className="px-1.5 py-1 text-gray-600 truncate max-w-[100px]">{t.description}</td>
                  <td className="px-1.5 py-1 text-gray-700 font-medium">{formatNaira(t.amount)}</td>
                  <td className="px-1.5 py-1">
                    <span
                      className={`px-1 py-0.5 text-[6px] font-medium rounded-full border ${
                        t.status === "completed"
                          ? "bg-green-50 text-green-700 border-green-200"
                          : "bg-yellow-50 text-yellow-700 border-yellow-200"
                      }`}
                    >
                      {t.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default BankOverview;