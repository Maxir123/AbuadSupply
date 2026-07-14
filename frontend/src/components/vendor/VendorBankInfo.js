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

// Section header – micro
const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-1 mb-1.5">
    <Icon className="w-3.5 h-3.5 text-blue-600" />
    <h3 className="text-[10px] font-semibold text-gray-800">{title}</h3>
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
      newErrors.bankAccountNumber = "≥10 digits";
    if (!bankDetails.iban.trim())
      newErrors.iban = "Required";
    else if (bankDetails.iban.length < 8)
      newErrors.iban = "≥8 chars";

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
      <div className="p-2 text-center max-w-xs mx-auto">
        <Alert variant="destructive" className="p-2 text-[9px]">
          <AlertCircle className="h-3 w-3" />
          <AlertTitle className="text-[9px]">Error</AlertTitle>
          <AlertDescription className="text-[8px]">Vendor info not found.</AlertDescription>
        </Alert>
      </div>
    );
  }

  const isEditMode = !!vendorInfo?.vendorBankInfo;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-1 sm:p-2">
      <Card className="w-full max-w-xl shadow-sm border-0 overflow-hidden">
        {/* Header – compact */}
        <div className="bg-blue-600 text-white p-2 flex items-center gap-1.5">
          <Landmark className="w-4 h-4" />
          <div>
            <h2 className="text-xs font-bold">
              {isEditMode ? "Update Bank Info" : "Add Bank Info"}
            </h2>
            <p className="text-[8px] text-blue-100">Manage payout account</p>
          </div>
        </div>

        <CardContent className="p-2">
          <form onSubmit={handleSubmit} className="space-y-2">
            <SectionHeader icon={Landmark} title="Bank Account Details" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              <div className="space-y-0.5">
                <Label htmlFor="accountHolderName" className="text-[8px] font-medium">Holder Name</Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-1.5 flex items-center pointer-events-none">
                    <User className="h-3 w-3 text-gray-400" />
                  </div>
                  <Input
                    id="accountHolderName"
                    name="accountHolderName"
                    value={bankDetails.accountHolderName}
                    onChange={handleChange}
                    className={`pl-6 h-7 text-[9px] ${errors.accountHolderName ? "border-red-500" : ""}`}
                    required
                  />
                </div>
                {errors.accountHolderName && <p className="text-[8px] text-red-500">{errors.accountHolderName}</p>}
              </div>

              <div className="space-y-0.5">
                <Label htmlFor="bankName" className="text-[8px] font-medium">Bank Name</Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-1.5 flex items-center pointer-events-none">
                    <Landmark className="h-3 w-3 text-gray-400" />
                  </div>
                  <Input
                    id="bankName"
                    name="bankName"
                    value={bankDetails.bankName}
                    onChange={handleChange}
                    className={`pl-6 h-7 text-[9px] ${errors.bankName ? "border-red-500" : ""}`}
                    required
                  />
                </div>
                {errors.bankName && <p className="text-[8px] text-red-500">{errors.bankName}</p>}
              </div>

              <div className="space-y-0.5">
                <Label htmlFor="bankAccountNumber" className="text-[8px] font-medium">Account Number</Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-1.5 flex items-center pointer-events-none">
                    <Hash className="h-3 w-3 text-gray-400" />
                  </div>
                  <Input
                    id="bankAccountNumber"
                    name="bankAccountNumber"
                    type="text"
                    value={bankDetails.bankAccountNumber}
                    onChange={handleChange}
                    className={`pl-6 h-7 text-[9px] ${errors.bankAccountNumber ? "border-red-500" : ""}`}
                    required
                  />
                </div>
                {errors.bankAccountNumber && <p className="text-[8px] text-red-500">{errors.bankAccountNumber}</p>}
              </div>

              <div className="space-y-0.5">
                <Label htmlFor="iban" className="text-[8px] font-medium">IBAN</Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-1.5 flex items-center pointer-events-none">
                    <Receipt className="h-3 w-3 text-gray-400" />
                  </div>
                  <Input
                    id="iban"
                    name="iban"
                    value={bankDetails.iban}
                    onChange={handleChange}
                    className={`pl-6 h-7 text-[9px] ${errors.iban ? "border-red-500" : ""}`}
                    required
                  />
                </div>
                {errors.iban && <p className="text-[8px] text-red-500">{errors.iban}</p>}
              </div>
            </div>

            <hr className="border-gray-200" />

            <Button
              type="submit"
              size="sm"
              className="w-full h-7 text-[9px] font-semibold"
              disabled={isSubmitting || isLoading}
            >
              {isSubmitting || isLoading ? (
                <>
                  <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                  Saving...
                </>
              ) : isEditMode ? (
                <>
                  <Edit className="mr-1 h-3 w-3" />
                  Update
                </>
              ) : (
                <>
                  <Save className="mr-1 h-3 w-3" />
                  Save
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