import React, { useState, useEffect } from "react";
import { Upload, Store, GraduationCap, Loader2 } from "lucide-react";
import { useRouter } from "next/router";
import { toast } from "react-toastify";
import axiosInstance from "@/utils/axiosInstance";
import Link from "next/link";
import { useSelector } from "react-redux";
import { useAuth } from "@clerk/nextjs";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const DEPARTMENTS = [
  "Accounting", "Architecture", "Banking and Finance", "Biochemistry",
  "Business Administration", "Chemical Engineering", "Civil Engineering",
  "Computer Engineering", "Computer Science", "Economics", "Electrical Engineering",
  "Estate Management", "Information Technology", "Law", "Mass Communication",
  "Mechanical Engineering", "Medicine and Surgery", "Nursing Science",
  "Petroleum Engineering", "Pharmacy", "Political Science", "Public Health",
  "Software Engineering",
];

const VendorRegister = () => {
  const router = useRouter();
  const [step, setStep] = useState(0); // 0 = type selection, 1 = form, 2 = payment processing
  const [loading, setLoading] = useState(false);
  const [vendorType, setVendorType] = useState(""); 
  
  // Settings fees
  const [studentFee, setStudentFee] = useState(5000);
  const [externalFee, setExternalFee] = useState(15000);

  // Form fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  // Student specific
  const [matricNumber, setMatricNumber] = useState("");
  const [department, setDepartment] = useState("");
  const [level, setLevel] = useState("");
  const [idCardFile, setIdCardFile] = useState(null);
  const [idCardPreview, setIdCardPreview] = useState(null);

  // External specific
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [govIdFile, setGovIdFile] = useState(null);
  const [govIdPreview, setGovIdPreview] = useState(null);
  const [guarantorName, setGuarantorName] = useState("");
  const [guarantorPhone, setGuarantorPhone] = useState("");
  const [guarantorRelationship, setGuarantorRelationship] = useState("");

  const formatNaira = (amount) =>
    new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0 }).format(amount);

  useEffect(() => {
    // Fetch public settings for fees
    axiosInstance.get(`/api/settings/public`)
      .then((res) => {
        if (res.data?.settings?.vendorRegistration) {
          setStudentFee(res.data.settings.vendorRegistration.studentFee || 5000);
          setExternalFee(res.data.settings.vendorRegistration.externalFee || 15000);
        }
      })
      .catch((err) => console.error("Error fetching settings:", err));
  }, []);

  const handleFileChange = (e, setFile, setPreview) => {
    const file = e.target.files[0];
    if (!file) return;
    const allowed = ["image/jpeg", "image/png", "image/jpg", "image/webp", "application/pdf"];
    if (!allowed.includes(file.type)) {
      toast.error("Only JPG, PNG, WEBP, or PDF files are accepted.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File size must be under 5MB.");
      return;
    }
    setFile(file);
    if (file.type.startsWith("image/")) {
      setPreview(URL.createObjectURL(file));
    } else {
      setPreview("PDF_DOCUMENT");
    }
  };

  const selectVendorType = (type) => {
    setVendorType(type);
    setStep(1);
  };

  const { getToken, isSignedIn } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isSignedIn) {
      toast.error("Please sign in or register first to apply as a vendor.");
      router.push("/user/login");
      return;
    }
    
    if (vendorType === "student" && !idCardFile) {
      toast.error("Please upload your student ID card.");
      return;
    }
    if (vendorType === "external" && !govIdFile) {
      toast.error("Please upload your Government ID.");
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append("vendorType", vendorType);
    formData.append("fullName", fullName);
    formData.append("email", email);
    formData.append("phoneNumber", phoneNumber);

    if (vendorType === "student") {
      formData.append("matricNumber", matricNumber);
      formData.append("department", department);
      formData.append("level", level);
      formData.append("studentIdCard", idCardFile);
    } else {
      formData.append("businessName", businessName);
      formData.append("businessType", businessType);
      formData.append("guarantorName", guarantorName);
      formData.append("guarantorPhone", guarantorPhone);
      formData.append("guarantorRelationship", guarantorRelationship);
      formData.append("governmentId", govIdFile);
    }

    try {
      const token = await getToken();

      // 1. Submit Application
      const applyRes = await axiosInstance.post(
        `/api/vendors/apply`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data"
          }
        }
      );

      if (applyRes.data.success && applyRes.data.vendorId) {
        setStep(2);
        // 2. Initiate Payment
        const payRes = await axiosInstance.post(
          `/api/vendors/apply/pay/${applyRes.data.vendorId}`,
          {}
        );
        window.location.href = payRes.data.paymentUrl;
      } else {
        toast.error(applyRes.data.error || "Registration failed.");
        setLoading(false);
      }
    } catch (error) {
      console.error("Registration error:", error);
      const msg = error.response?.data?.message || error.response?.data?.error || "Something went wrong.";
      toast.error(msg);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-2xl">
        <h2 className="text-center text-3xl font-extrabold text-gray-900 mb-2">Become a Vendor</h2>
        <p className="text-center text-sm text-gray-500 mb-8">Join the AbuadSupply marketplace</p>

        {/* Step 0: Vendor Type Selection */}
        {step === 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 px-4">
            {/* Student Vendor Option */}
            <Card 
              onClick={() => selectVendorType("student")}
              className="cursor-pointer transition-all hover:shadow-md hover:border-blue-500 border-2 border-transparent group"
            >
              <CardContent className="p-6 flex flex-col items-center text-center h-full">
                <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-4 group-hover:bg-blue-100 transition-colors">
                  <GraduationCap className="text-blue-600 w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Student Vendor</h3>
                <p className="text-gray-500 text-sm mb-4">For active ABUAD students wanting to sell on campus.</p>
                <div className="mt-auto">
                  <span className="text-2xl font-bold text-gray-900">{formatNaira(studentFee)}</span>
                  <span className="text-xs text-gray-500 block">one-time registration</span>
                </div>
              </CardContent>
            </Card>

            {/* External Vendor Option */}
            <Card 
              onClick={() => selectVendorType("external")}
              className="cursor-pointer transition-all hover:shadow-md hover:border-indigo-500 border-2 border-transparent group"
            >
              <CardContent className="p-6 flex flex-col items-center text-center h-full">
                <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mb-4 group-hover:bg-indigo-100 transition-colors">
                  <Store className="text-indigo-600 w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">External Vendor</h3>
                <p className="text-gray-500 text-sm mb-4">For external businesses and non-students selling to the campus community.</p>
                <div className="mt-auto">
                  <span className="text-2xl font-bold text-gray-900">{formatNaira(externalFee)}</span>
                  <span className="text-xs text-gray-500 block">one-time registration</span>
                </div>
              </CardContent>
            </Card>
            <div className="md:col-span-2 text-center mt-4">
              <p className="text-sm text-gray-600">Already have a store? <Link href="/vendor/login" className="text-blue-600 font-medium hover:underline">Sign in</Link></p>
            </div>
          </div>
        )}

        {/* Step 1: Application Form */}
        {step === 1 && (
          <Card className="mx-4 sm:mx-0">
            <CardHeader className="flex flex-row items-center justify-between pb-4">
              <CardTitle className="text-xl">
                {vendorType === "student" ? "Student Vendor Application" : "External Vendor Application"}
              </CardTitle>
              <button type="button" onClick={() => setStep(0)} className="text-sm text-blue-600 hover:underline">
                Change Type
              </button>
            </CardHeader>
            <CardContent>
              <form className="space-y-6" onSubmit={handleSubmit}>
                {/* Common Fields */}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="sm:col-span-2 space-y-2">
                    <Label htmlFor="fullName">Full Name *</Label>
                    <Input id="fullName" type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address *</Label>
                    <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phoneNumber">Phone Number *</Label>
                    <Input id="phoneNumber" type="tel" required value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
                  </div>
                </div>

                <hr className="border-gray-200" />

                {/* Student Fields */}
                {vendorType === "student" && (
                  <>
                    <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-sm text-blue-700">
                      🎓 We need these details to verify your ABUAD student status.
                    </div>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="matricNumber">Matric Number *</Label>
                        <Input id="matricNumber" type="text" required value={matricNumber} onChange={(e) => setMatricNumber(e.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="level">Level *</Label>
                        <Select required value={level} onValueChange={setLevel}>
                          <SelectTrigger id="level">
                            <SelectValue placeholder="Select Level" />
                          </SelectTrigger>
                          <SelectContent>
                            {["100","200","300","400","500","600","PG"].map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="sm:col-span-2 space-y-2">
                        <Label htmlFor="department">Department *</Label>
                        <Select required value={department} onValueChange={setDepartment}>
                          <SelectTrigger id="department">
                            <SelectValue placeholder="Select your department" />
                          </SelectTrigger>
                          <SelectContent>
                            {DEPARTMENTS.map((dept) => <SelectItem key={dept} value={dept}>{dept}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="sm:col-span-2 space-y-2">
                        <Label>Student ID Card (Front) *</Label>
                        {!idCardPreview ? (
                          <Label htmlFor="idCardFile" className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition">
                            <Upload className="text-gray-400 mb-2 w-7 h-7" />
                            <span className="text-sm text-gray-500 font-normal">Upload ID card (Image or PDF)</span>
                            <input id="idCardFile" type="file" required accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={(e) => handleFileChange(e, setIdCardFile, setIdCardPreview)} />
                          </Label>
                        ) : (
                          <div className="relative rounded-lg overflow-hidden border border-gray-200">
                            {idCardPreview === "PDF_DOCUMENT" ? (
                              <div className="w-full h-32 bg-gray-100 flex items-center justify-center text-gray-500 font-medium">PDF Document Selected</div>
                            ) : (
                              <img src={idCardPreview} alt="Preview" className="w-full h-32 object-cover" />
                            )}
                            <Button type="button" variant="destructive" size="sm" onClick={() => { setIdCardFile(null); setIdCardPreview(null); }} className="absolute top-2 right-2 h-7 px-2 text-xs">Remove</Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* External Fields */}
                {vendorType === "external" && (
                  <>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="businessName">Business Name *</Label>
                        <Input id="businessName" type="text" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="businessType">Business Type *</Label>
                        <Input id="businessType" type="text" required placeholder="e.g. Fashion, Electronics" value={businessType} onChange={(e) => setBusinessType(e.target.value)} />
                      </div>
                      <div className="sm:col-span-2 space-y-2">
                        <Label>Government ID (NIN, Driver&apos;s License, etc.) *</Label>
                        {!govIdPreview ? (
                          <Label htmlFor="govIdFile" className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 transition">
                            <Upload className="text-gray-400 mb-2 w-7 h-7" />
                            <span className="text-sm text-gray-500 font-normal">Upload Government ID (Image or PDF)</span>
                            <input id="govIdFile" type="file" required accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={(e) => handleFileChange(e, setGovIdFile, setGovIdPreview)} />
                          </Label>
                        ) : (
                          <div className="relative rounded-lg overflow-hidden border border-gray-200">
                            {govIdPreview === "PDF_DOCUMENT" ? (
                              <div className="w-full h-32 bg-gray-100 flex items-center justify-center text-gray-500 font-medium">PDF Document Selected</div>
                            ) : (
                              <img src={govIdPreview} alt="Preview" className="w-full h-32 object-cover" />
                            )}
                            <Button type="button" variant="destructive" size="sm" onClick={() => { setGovIdFile(null); setGovIdPreview(null); }} className="absolute top-2 right-2 h-7 px-2 text-xs">Remove</Button>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <h4 className="font-semibold text-gray-800 text-md pt-2 border-t mt-4">Guarantor Details</h4>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div className="sm:col-span-2 space-y-2">
                        <Label htmlFor="guarantorName">Guarantor Full Name *</Label>
                        <Input id="guarantorName" type="text" required value={guarantorName} onChange={(e) => setGuarantorName(e.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="guarantorPhone">Guarantor Phone *</Label>
                        <Input id="guarantorPhone" type="tel" required value={guarantorPhone} onChange={(e) => setGuarantorPhone(e.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="guarantorRelationship">Relationship *</Label>
                        <Input id="guarantorRelationship" type="text" required placeholder="e.g. Parent, Sibling" value={guarantorRelationship} onChange={(e) => setGuarantorRelationship(e.target.value)} />
                      </div>
                    </div>
                  </>
                )}

                <div className="pt-4">
                  <Button 
                    type="submit" 
                    disabled={loading} 
                    className={`w-full py-6 text-md ${vendorType === "student" ? "bg-blue-600 hover:bg-blue-700" : "bg-indigo-600 hover:bg-indigo-700"}`}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Processing...
                      </>
                    ) : `Pay ${formatNaira(vendorType === "student" ? studentFee : externalFee)} & Submit Application`}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Payment Processing (Redirecting) */}
        {step === 2 && (
          <Card className="mx-4 sm:mx-0 text-center py-12">
            <CardContent className="pt-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Loader2 className="h-8 w-8 text-green-600 animate-spin" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Redirecting to Paystack...</h3>
              <p className="text-gray-500 text-sm mt-2">Please do not close this window.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default VendorRegister;
