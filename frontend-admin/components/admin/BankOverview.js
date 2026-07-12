import React from "react";
import { Landmark, Plus, Pencil, Trash2 } from "lucide-react";

// Nigerian Naira formatter
const formatNaira = (amount) => {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount);
};

// Mock data – replace with actual data from your state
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
  // Add more mock accounts if needed
];

const mockTransactions = [
  {
    id: 1,
    date: "2025-03-20T10:30:00Z",
    amount: 50000,
    status: "completed",
    description: "Withdrawal request approved",
  },
  {
    id: 2,
    date: "2025-03-18T14:20:00Z",
    amount: 25000,
    status: "pending",
    description: "Withdrawal request",
  },
  {
    id: 3,
    date: "2025-03-15T09:45:00Z",
    amount: 125000,
    status: "completed",
    description: "Commission payout",
  },
];

const BankOverview = () => {
  return (
    <div className="p-4 sm:p-6 md:p-8 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="p-6 mb-6 rounded-xl bg-white border border-gray-100 flex justify-between items-center flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
            <Landmark className="w-6 h-6 text-blue-600" />
          </div>
          <h1 className="text-xl font-bold">Bank Overview</h1>
        </div>
        <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          <Plus className="w-4 h-4" />
          Add Bank Account
        </button>
      </div>

      {/* Bank Accounts Section */}
      <h2 className="text-lg font-bold mb-4">Bank Accounts</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {mockBankAccounts.length === 0 ? (
          <div className="col-span-1 md:col-span-2 p-6 rounded-xl bg-white border border-gray-100 text-center">
            <p className="text-gray-500">No bank accounts added yet.</p>
          </div>
        ) : (
          mockBankAccounts.map((account) => (
            <div
              key={account.id}
              className="p-6 rounded-xl bg-white border border-gray-100 relative"
            >
              {account.isDefault && (
                <span className="absolute top-4 right-4 bg-blue-100 text-blue-700 text-xs font-semibold px-2 py-1 rounded-full">
                  Default
                </span>
              )}
              <h3 className="text-lg font-bold mb-2">{account.bankName}</h3>
              <p className="text-sm text-gray-600 mb-1">
                Account Holder: {account.accountHolder}
              </p>
              <p className="text-sm text-gray-600 mb-1">
                Account Number: {account.accountNumber}
              </p>
              <p className="text-sm text-gray-600 mb-1">
                IBAN: {account.iban}
              </p>
              <p className="text-sm text-gray-600 mb-4">
                SWIFT/BIC: {account.swift}
              </p>
              <div className="flex gap-2 justify-end mt-4">
                <button className="flex items-center gap-1 px-3 py-1.5 text-sm text-blue-600 border border-blue-600 rounded hover:bg-blue-50 transition-colors">
                  <Pencil className="w-4 h-4" />
                  Edit
                </button>
                <button className="flex items-center gap-1 px-3 py-1.5 text-sm text-red-600 border border-red-600 rounded hover:bg-red-50 transition-colors">
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Recent Transactions */}
      <h2 className="text-lg font-bold mb-4">Recent Transactions</h2>
      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 font-semibold text-gray-900">Date</th>
                <th className="px-6 py-3 font-semibold text-gray-900">Description</th>
                <th className="px-6 py-3 font-semibold text-gray-900">Amount</th>
                <th className="px-6 py-3 font-semibold text-gray-900">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {mockTransactions.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-gray-700">
                    {new Date(t.date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-gray-700">{t.description}</td>
                  <td className="px-6 py-4 text-gray-700">{formatNaira(t.amount)}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2 py-1 text-xs font-medium rounded-full ${
                        t.status === "completed"
                          ? "bg-green-100 text-green-700 border border-green-200"
                          : "bg-yellow-100 text-yellow-700 border border-yellow-200"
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