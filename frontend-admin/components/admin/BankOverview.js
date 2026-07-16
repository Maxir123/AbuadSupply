import React from "react";
import { Landmark, Plus, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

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
    <div className="p-1 sm:p-2 md:p-3 bg-gray-50 min-h-screen space-y-1 sm:space-y-2">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-white rounded border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-blue-100 flex items-center justify-center">
            <Landmark className="w-4 h-4 text-blue-600" />
          </div>
          <h1 className="text-sm font-bold text-gray-800">Bank Overview</h1>
        </div>
        <button className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded text-sm font-medium transition-colors">
          <Plus className="w-4 h-4" />
          Add
        </button>
      </div>

      {/* ── Bank Accounts ── */}
      <div>
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Accounts</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {mockBankAccounts.length === 0 ? (
            <div className="col-span-1 md:col-span-2 p-4 bg-white rounded border border-gray-100 text-center text-sm text-gray-400">
              No bank accounts added yet.
            </div>
          ) : (
            mockBankAccounts.map((account) => (
              <div key={account.id} className="p-3 bg-white rounded border border-gray-100 shadow-sm relative">
                {account.isDefault && (
                  <Badge variant="default" className="absolute top-2 right-2 text-xs">
                    Default
                  </Badge>
                )}
                <h3 className="text-sm font-bold text-gray-800">{account.bankName}</h3>
                <p className="text-sm text-gray-600">
                  {account.accountHolder} · {account.accountNumber}
                </p>
                <p className="text-xs text-gray-400">
                  IBAN: {account.iban} · SWIFT: {account.swift}
                </p>
                <div className="flex gap-1 justify-end mt-2">
                  <button className="flex items-center gap-1 px-2 py-1 text-xs text-blue-600 border border-blue-600 rounded hover:bg-blue-50 transition">
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button className="flex items-center gap-1 px-2 py-1 text-xs text-red-600 border border-red-600 rounded hover:bg-red-50 transition">
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ── Recent Transactions ── */}
      <div>
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Recent Transactions</h2>

        {/* ─── MOBILE CARD VIEW (hidden on md+) ─── */}
        <div className="block md:hidden space-y-2">
          {mockTransactions.length === 0 ? (
            <div className="p-4 bg-white rounded border border-gray-100 text-center text-sm text-gray-400">
              No transactions found.
            </div>
          ) : (
            mockTransactions.map((t) => (
              <div key={t.id} className="bg-white rounded border border-gray-100 p-3 shadow-sm space-y-1.5">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-semibold text-sm">{t.description}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(t.date).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="font-bold text-sm">{formatNaira(t.amount)}</span>
                </div>
                <div className="flex justify-end">
                  <Badge
                    variant={t.status === "completed" ? "default" : "secondary"}
                    className="text-xs capitalize"
                  >
                    {t.status}
                  </Badge>
                </div>
              </div>
            ))
          )}
        </div>

        {/* ─── DESKTOP TABLE (hidden on mobile) ─── */}
        <div className="hidden md:block bg-white border border-gray-100 rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-2 font-semibold text-gray-500">Date</th>
                  <th className="px-4 py-2 font-semibold text-gray-500">Description</th>
                  <th className="px-4 py-2 font-semibold text-gray-500">Amount</th>
                  <th className="px-4 py-2 font-semibold text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {mockTransactions.map((t) => (
                  <tr key={t.id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-2 text-gray-600">
                      {new Date(t.date).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-2 text-gray-600">{t.description}</td>
                    <td className="px-4 py-2 text-gray-700 font-medium">{formatNaira(t.amount)}</td>
                    <td className="px-4 py-2">
                      <Badge
                        variant={t.status === "completed" ? "default" : "secondary"}
                        className="text-xs capitalize"
                      >
                        {t.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BankOverview;