/**
 * PlatformBankingInfo.js
 * Superadmin-only component. Rendered by /pages/platform-banking.js.
 * Styled consistently with BankOverview.js patterns.
 */
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import InlineAlert from "@/components/common/InlineAlert";
import { format } from "date-fns";
import { Building2, Pencil, Save, X, Loader2 } from "lucide-react";

import {
  fetchPlatformBankInfo,
  updatePlatformBankInfo,
  clearSuperAdminMessage,
  clearSuperAdminError,
} from "@/redux/slices/superAdminSlice";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const PlatformBankingInfo = () => {
  const dispatch = useDispatch();
  const { bankInfo, isLoading, error, message } = useSelector((s) => s.superAdmin);

  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({
    bankName: "",
    accountNumber: "",
    accountHolderName: "",
    bankCode: "",
  });
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    dispatch(fetchPlatformBankInfo());
  }, [dispatch]);

  // Sync form when bankInfo loads
  useEffect(() => {
    if (bankInfo) {
      setForm({
        bankName: bankInfo.bankName || "",
        accountNumber: bankInfo.accountNumber || "",
        accountHolderName: bankInfo.accountHolderName || "",
        bankCode: bankInfo.bankCode || "",
      });
    }
  }, [bankInfo]);

  useEffect(() => {
    if (message) {
      setAlert({ type: "success", message });
      dispatch(clearSuperAdminMessage());
    }
  }, [message, dispatch]);

  useEffect(() => {
    if (error) {
      setAlert({ type: "error", message: error });
      dispatch(clearSuperAdminError());
    }
  }, [error, dispatch]);

  const handleEdit = () => {
    // Pre-populate form with current values (may already be synced, but be explicit)
    setForm({
      bankName: bankInfo?.bankName || "",
      accountNumber: bankInfo?.accountNumber || "",
      accountHolderName: bankInfo?.accountHolderName || "",
      bankCode: bankInfo?.bankCode || "",
    });
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!form.bankName.trim() || !form.accountNumber.trim() || !form.accountHolderName.trim()) {
      setAlert({ type: "error", message: "Bank name, account number, and account holder name are required" });
      return;
    }
    setIsSubmitting(true);
    const result = await dispatch(updatePlatformBankInfo(form));
    if (result.meta.requestStatus === "fulfilled") {
      setIsEditing(false);
    }
    setIsSubmitting(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  return (
    <div className="p-1 sm:p-2 md:p-3 bg-gray-50 min-h-screen space-y-2">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-white rounded border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded bg-blue-100 flex items-center justify-center">
            <Building2 className="w-4 h-4 text-blue-600" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-gray-800">Platform Banking Info</h1>
            <p className="text-xs text-gray-500">
              Settlement bank account for platform revenue (fees, subscriptions, payouts)
            </p>
          </div>
        </div>
        {!isEditing && !isLoading && (
          <Button
            size="sm"
            variant="outline"
            className="flex items-center gap-1.5"
            onClick={handleEdit}
            id="platform-bank-edit-btn"
          >
            <Pencil className="w-3.5 h-3.5" />
            {bankInfo ? "Edit" : "Configure"}
          </Button>
        )}
      </div>

      <InlineAlert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

      {/* Loading state */}
      {isLoading && !bankInfo && (
        <div className="flex items-center justify-center py-12 text-muted-foreground text-sm gap-2 bg-white rounded border border-gray-100 shadow-sm">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading bank information…
        </div>
      )}

      {/* Not yet configured (and not loading) */}
      {!isLoading && !bankInfo && !isEditing && (
        <div className="p-6 bg-white rounded border border-dashed border-gray-200 text-center text-sm text-gray-400 space-y-3">
          <Building2 className="w-8 h-8 mx-auto text-gray-300" />
          <p>Platform banking information has not been configured yet.</p>
          <Button
            size="sm"
            onClick={handleEdit}
            className="bg-blue-600 hover:bg-blue-700 text-white"
            id="platform-bank-configure-btn"
          >
            Configure Now
          </Button>
        </div>
      )}

      {/* View mode */}
      {!isEditing && bankInfo && (
        <div className="p-4 bg-white rounded border border-gray-100 shadow-sm space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-0.5">Bank Name</p>
              <p className="text-sm font-semibold text-gray-800">{bankInfo.bankName}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-0.5">Account Number</p>
              <p className="text-sm font-semibold text-gray-800 font-mono">{bankInfo.accountNumber}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-0.5">Account Holder</p>
              <p className="text-sm font-semibold text-gray-800">{bankInfo.accountHolderName}</p>
            </div>
            {bankInfo.bankCode && (
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-0.5">Bank Code</p>
                <p className="text-sm font-semibold text-gray-800">{bankInfo.bankCode}</p>
              </div>
            )}
          </div>
          {(bankInfo.updatedBy || bankInfo.updatedAt) && (
            <div className="pt-3 border-t border-gray-100 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-400">
              {bankInfo.updatedBy && (
                <span>
                  Last updated by{" "}
                  <span className="font-medium text-gray-600">
                    {bankInfo.updatedBy.name || bankInfo.updatedBy.email}
                  </span>
                </span>
              )}
              {bankInfo.updatedAt && (
                <span>{format(new Date(bankInfo.updatedAt), "MMM dd, yyyy 'at' HH:mm")}</span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Edit mode */}
      {isEditing && (
        <div className="p-4 bg-white rounded border border-blue-100 shadow-sm space-y-4">
          <h2 className="text-sm font-semibold text-gray-700">
            {bankInfo ? "Update Banking Details" : "Configure Platform Bank Account"}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="bankName" className="text-xs font-medium text-gray-700">
                Bank Name <span className="text-red-500">*</span>
              </label>
              <Input
                id="bankName"
                name="bankName"
                placeholder="e.g. First Bank of Nigeria"
                value={form.bankName}
                onChange={handleChange}
                disabled={isSubmitting}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="accountNumber" className="text-xs font-medium text-gray-700">
                Account Number <span className="text-red-500">*</span>
              </label>
              <Input
                id="accountNumber"
                name="accountNumber"
                placeholder="10-digit account number"
                value={form.accountNumber}
                onChange={handleChange}
                disabled={isSubmitting}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="accountHolderName" className="text-xs font-medium text-gray-700">
                Account Holder Name <span className="text-red-500">*</span>
              </label>
              <Input
                id="accountHolderName"
                name="accountHolderName"
                placeholder="Name on the bank account"
                value={form.accountHolderName}
                onChange={handleChange}
                disabled={isSubmitting}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="bankCode" className="text-xs font-medium text-gray-700">
                Bank Code <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <Input
                id="bankCode"
                name="bankCode"
                placeholder="e.g. 011"
                value={form.bankCode}
                onChange={handleChange}
                disabled={isSubmitting}
              />
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <Button
              id="platform-bank-save-btn"
              onClick={handleSave}
              disabled={isSubmitting}
              className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save
            </Button>
            <Button
              id="platform-bank-cancel-btn"
              variant="outline"
              onClick={handleCancel}
              disabled={isSubmitting}
              className="flex items-center gap-1.5"
            >
              <X className="w-4 h-4" />
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlatformBankingInfo;
