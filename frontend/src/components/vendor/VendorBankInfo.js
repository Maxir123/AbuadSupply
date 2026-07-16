// Third-party library imports
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  Landmark,
  User,
  Hash,
  Receipt,
  Save,
  Edit,
  Loader2,
  AlertCircle
} from "lucide-react";

// Local imports (Redux slices)
import {
  createVendorBankInfo,
  getVendorInfo,
  updateVendorBankInfo,
} from "@/redux/slices/vendorSlice";

// Shadcn UI components
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// Section header – responsive sizing
const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-2 mb-3 sm:mb-4">
    <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
    <h3 className="text-xs sm:text-sm font-semibold text-gray-800">{title}</h3>
  </div>
);

const VendorBankInfo = () => {
  const dispatch = useDispatch();
  const { vendorInfo, isLoading } = useSelector((state) => state.vendors);
  const [bankDetails, setBankDetails] = useState({
    accountHolderName: "",
    bankName: "",
    bankAccountNumber: "",
    iban: "",
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (vendorInfo?.vendorBankInfo) {
      setBankDetails({
        accountHolderName: vendorInfo.vendorBankInfo.accountHolderName || "",
        bankName: vendorInfo.vendorBankInfo.bankName || "",
        bankAccountNumber: vendorInfo.vendorBankInfo.bankAccountNumber || "",
        iban: vendorInfo.vendorBankInfo.iban || "",
      });
    }
  }, [vendorInfo]);

  const validateForm = () => {
    const newErrors = {};
    if (!bankDetails.accountHolderName.trim())
      newErrors.accountHolderName = "Required";
    if (!bankDetails.bankName.trim())
      newErrors.bankName = "Required";
    if (!bankDetails.bankAccountNumber.trim())
      newErrors.bankAccountNumber = "Required";
    else if (!/^\d{10,}$/.test(bankDetails.bankAccountNumber))
      newErrors.bankAccountNumber = "≥10 digits required";
    if (!bankDetails.iban.trim())
      newErrors.iban = "Required";
    else if (bankDetails.iban.length < 8)
      newErrors.iban = "≥8 characters required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setBankDetails((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    let result;
    try {
      if (vendorInfo?.vendorBankInfo) {
        result = await dispatch(
          updateVendorBankInfo({ bankDetails, vendorId: vendorInfo._id })
        );
      } else {
        result = await dispatch(
          createVendorBankInfo({ bankDetails, vendorId: vendorInfo._id })
        );
      }

      if (
        result.type === "vendors/updateVendorBankInfo/fulfilled" ||
        result.type === "vendors/createVendorBankInfo/fulfilled"
      ) {
        toast.success("Bank info saved!");
        await dispatch(getVendorInfo(vendorInfo._id));
      } else {
        toast.error(result.payload?.message || "Update failed.");
      }
    } catch {
      toast.error("Unexpected error.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!vendorInfo && !isLoading) {
    return (
      <div className="p-4 text-center max-w-sm mx-auto">
        <Alert variant="destructive" className="p-3 text-xs sm:text-sm">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle className="text-xs sm:text-sm font-bold">Error</AlertTitle>
          <AlertDescription className="text-xs">Vendor info not found.</AlertDescription>
        </Alert>
      </div>
    );
  }

  const isEditMode = !!vendorInfo?.vendorBankInfo;

  return (
    /* Removed min-h-screen vertical trapping; uses natural container padding */
    <div className="w-full max-w-2xl mx-auto p-3 sm:p-6 lg:p-8">
      <Card className="w-full shadow-sm border border-gray-100 rounded-lg overflow-hidden">
        {/* Header – comfortably sized */}
        <div className="bg-blue-600 text-white p-4 sm:p-6 flex items-center gap-3">
          <Landmark className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
          <div>
            <h2 className="text-base sm:text-lg font-bold">
              {isEditMode ? "Update Bank Info" : "Add Bank Info"}
            </h2>
            <p className="text-xs sm:text-sm text-blue-100 mt-0.5">Manage your payout account details</p>
          </div>
        </div>

        <CardContent className="p-4 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
            <SectionHeader icon={Landmark} title="Bank Account Details" />
            
            {/* Grid layout: 1 column on phone, 2 columns on desktop with comfortable gap */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-5">
              <div className="space-y-1 sm:space-y-1.5">
                <Label htmlFor="accountHolderName" className="text-xs sm:text-sm font-medium text-gray-700">
                  Holder Name
                </Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                    <User className="h-4 w-4 text-gray-400" />
                  </div>
                  <Input
                    id="accountHolderName"
                    name="accountHolderName"
                    value={bankDetails.accountHolderName}
                    onChange={handleChange}
                    className={`pl-9 h-9 sm:h-10 text-xs sm:text-sm ${errors.accountHolderName ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                    placeholder="e.g. John Doe"
                    required
                  />
                </div>
                {errors.accountHolderName && <p className="text-[11px] sm:text-xs text-red-500">{errors.accountHolderName}</p>}
              </div>

              <div className="space-y-1 sm:space-y-1.5">
                <Label htmlFor="bankName" className="text-xs sm:text-sm font-medium text-gray-700">
                  Bank Name
                </Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                    <Landmark className="h-4 w-4 text-gray-400" />
                  </div>
                  <Input
                    id="bankName"
                    name="bankName"
                    value={bankDetails.bankName}
                    onChange={handleChange}
                    className={`pl-9 h-9 sm:h-10 text-xs sm:text-sm ${errors.bankName ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                    placeholder="e.g. Chase Bank"
                    required
                  />
                </div>
                {errors.bankName && <p className="text-[11px] sm:text-xs text-red-500">{errors.bankName}</p>}
              </div>

              <div className="space-y-1 sm:space-y-1.5">
                <Label htmlFor="bankAccountNumber" className="text-xs sm:text-sm font-medium text-gray-700">
                  Account Number
                </Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                    <Hash className="h-4 w-4 text-gray-400" />
                  </div>
                  <Input
                    id="bankAccountNumber"
                    name="bankAccountNumber"
                    type="text"
                    value={bankDetails.bankAccountNumber}
                    onChange={handleChange}
                    className={`pl-9 h-9 sm:h-10 text-xs sm:text-sm ${errors.bankAccountNumber ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                    placeholder="0123456789"
                    required
                  />
                </div>
                {errors.bankAccountNumber && <p className="text-[11px] sm:text-xs text-red-500">{errors.bankAccountNumber}</p>}
              </div>

              <div className="space-y-1 sm:space-y-1.5">
                <Label htmlFor="iban" className="text-xs sm:text-sm font-medium text-gray-700">
                  IBAN / Routing Number
                </Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                    <Receipt className="h-4 w-4 text-gray-400" />
                  </div>
                  <Input
                    id="iban"
                    name="iban"
                    value={bankDetails.iban}
                    onChange={handleChange}
                    className={`pl-9 h-9 sm:h-10 text-xs sm:text-sm ${errors.iban ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                    placeholder="US0000000000000"
                    required
                  />
                </div>
                {errors.iban && <p className="text-[11px] sm:text-xs text-red-500">{errors.iban}</p>}
              </div>
            </div>

            <hr className="border-gray-100 my-2 sm:my-4" />

            <Button
              type="submit"
              className="w-full h-9 sm:h-10 text-xs sm:text-sm font-semibold transition-all"
              disabled={isSubmitting || isLoading}
            >
              {isSubmitting || isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving Changes...
                </>
              ) : isEditMode ? (
                <>
                  <Edit className="mr-2 h-4 w-4" />
                  Update Bank Details
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Save Bank Details
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default VendorBankInfo;