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

// Section header component
const SectionHeader = ({ icon: Icon, title }) => (
  <div className="flex items-center gap-2 mb-4">
    <Icon className="w-5 h-5 text-blue-600" />
    <h3 className="text-lg font-semibold">{title}</h3>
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
      newErrors.accountHolderName = "Account holder name is required";
    if (!bankDetails.bankName.trim())
      newErrors.bankName = "Bank name is required";
    if (!bankDetails.bankAccountNumber.trim())
      newErrors.bankAccountNumber = "Account number is required";
    else if (!/^\d{10,}$/.test(bankDetails.bankAccountNumber))
      newErrors.bankAccountNumber = "Account number must be at least 10 digits";
    if (!bankDetails.iban.trim())
      newErrors.iban = "IBAN is required";
    else if (bankDetails.iban.length < 8)
      newErrors.iban = "IBAN must be at least 8 characters";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setBankDetails((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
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
        toast.success("Bank information saved successfully!");
        await dispatch(getVendorInfo(vendorInfo._id));
      } else {
        toast.error(result.payload?.message || "Failed to update bank information.");
      }
    } catch (error) {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!vendorInfo && !isLoading) {
    return (
      <div className="p-8 text-center max-w-lg mx-auto">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            Vendor information not found. Please log in again.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const isEditMode = !!vendorInfo?.vendorBankInfo;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 sm:p-6 md:p-8">
      <Card className="w-full max-w-3xl shadow-lg border-0 overflow-hidden">
        {/* Header */}
        <div className="bg-blue-600 text-white p-6 sm:p-8 flex items-center gap-4">
          <Landmark className="w-10 h-10" />
          <div>
            <h2 className="text-2xl font-bold">
              {isEditMode ? "Update Bank Information" : "Add Bank Information"}
            </h2>
            <p className="text-blue-100 mt-1">
              Manage your payout account details
            </p>
          </div>
        </div>

        <CardContent className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-8">
            <div>
              <SectionHeader icon={Landmark} title="Bank Account Details" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                
                <div className="space-y-2">
                  <Label htmlFor="accountHolderName">Account Holder Name</Label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className="h-5 w-5 text-gray-400" />
                    </div>
                    <Input
                      id="accountHolderName"
                      name="accountHolderName"
                      value={bankDetails.accountHolderName}
                      onChange={handleChange}
                      className={`pl-10 ${errors.accountHolderName ? "border-red-500" : ""}`}
                      required
                    />
                  </div>
                  {errors.accountHolderName && (
                    <p className="text-sm text-red-500">{errors.accountHolderName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bankName">Bank Name</Label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Landmark className="h-5 w-5 text-gray-400" />
                    </div>
                    <Input
                      id="bankName"
                      name="bankName"
                      value={bankDetails.bankName}
                      onChange={handleChange}
                      className={`pl-10 ${errors.bankName ? "border-red-500" : ""}`}
                      required
                    />
                  </div>
                  {errors.bankName && (
                    <p className="text-sm text-red-500">{errors.bankName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bankAccountNumber">Account Number</Label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Hash className="h-5 w-5 text-gray-400" />
                    </div>
                    <Input
                      id="bankAccountNumber"
                      name="bankAccountNumber"
                      type="text"
                      value={bankDetails.bankAccountNumber}
                      onChange={handleChange}
                      className={`pl-10 ${errors.bankAccountNumber ? "border-red-500" : ""}`}
                      required
                    />
                  </div>
                  {errors.bankAccountNumber && (
                    <p className="text-sm text-red-500">{errors.bankAccountNumber}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="iban">IBAN (International Bank Account Number)</Label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Receipt className="h-5 w-5 text-gray-400" />
                    </div>
                    <Input
                      id="iban"
                      name="iban"
                      value={bankDetails.iban}
                      onChange={handleChange}
                      className={`pl-10 ${errors.iban ? "border-red-500" : ""}`}
                      required
                    />
                  </div>
                  {errors.iban && (
                    <p className="text-sm text-red-500">{errors.iban}</p>
                  )}
                </div>
              </div>
            </div>

            <hr className="border-gray-200" />

            <Button
              type="submit"
              className="w-full py-6 text-lg font-semibold"
              disabled={isSubmitting || isLoading}
            >
              {isSubmitting || isLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Saving...
                </>
              ) : isEditMode ? (
                <>
                  <Edit className="mr-2 h-5 w-5" />
                  Update Bank Info
                </>
              ) : (
                <>
                  <Save className="mr-2 h-5 w-5" />
                  Save Bank Info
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