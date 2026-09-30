import React, { useState, useEffect } from "react";
import { Upload, Store, GraduationCap, Loader2, ArrowLeft } from "lucide-react";
import { useRouter } from "next/router";
import { toast } from "react-toastify";
import axiosInstance from "@/utils/axiosInstance";
import Link from "next/link";
import { useSelector } from "react-redux";
import { useAuth, useUser } from "@clerk/nextjs";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const DEPARTMENTS = [
  // College of Engineering
  "Aeronautical and Astronautical Engineering",
  "Agricultural Engineering",
  "Biomedical Engineering",
  "Chemical Engineering",
  "Civil Engineering",
  "Computer Engineering",
  "Electrical/Electronics Engineering",
  "Mechanical Engineering",
  "Mechatronics Engineering",
  "Petroleum Engineering",

  // College of Science & Technology
  "Agriculture",
  "Anatomy",
  "Biochemistry",
  "Biotechnology",
  "Computer Science",
  "Geology",
  "Human Biology",
  "Human Nutrition and Dietetics",
  "Industrial Chemistry",
  "Mathematics",
  "Medical Laboratory Science",
  "Microbiology",
  "Petroleum Chemistry",
  "Pharmacology",
  "Physics",
  "Physiology",

  // College of Health Sciences
  "Dentistry",
  "Medicine and Surgery",
  "Nursing",
  "Optometry",
  "Pharmacy",
  "Public Health",

  // College of Management Sciences
  "Accounting",
  "Banking & Finance",
  "Business Administration",
  "Entrepreneurship",
  "Marketing",
  "Tourism and Events Management",

  // College of Arts, Social & Management Sciences
  "Economics",
  "English",
  "Intelligence and Security Studies",
  "International Relations and Diplomacy",
  "Law",
  "Media & Communication Studies",
  "Peace and Conflict Studies",
  "Performing & Theater Arts",
  "Political Science",
  "Social Justice",
  "Sociology",

  // College of Environmental Sciences
  "Architecture",

  // General
  "GST",
];

const VendorRegister = () => {
  const router = useRouter();
  const { userInfo } = useSelector((state) => state.user);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [vendorType, setVendorType] = useState("");
  const [studentFee, setStudentFee] = useState(5000);
  const [externalFee, setExternalFee] = useState(15000);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const [matricNumber, setMatricNumber] = useState("");
  const [department, setDepartment] = useState("");
  const [level, setLevel] = useState("");
  const [idCardFile, setIdCardFile] = useState(null);
  const [idCardPreview, setIdCardPreview] = useState(null);

  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [govIdFile, setGovIdFile] = useState(null);
  const [govIdPreview, setGovIdPreview] = useState(null);
  const [guarantorName, setGuarantorName] = useState("");
  const [guarantorPhone, setGuarantorPhone] = useState("");
  const [guarantorRelationship, setGuarantorRelationship] = useState("");
  const [applicationNote, setApplicationNote] = useState("");

  const [banks, setBanks] = useState([]);
  const [bankCode, setBankCode] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [resolvingAccount, setResolvingAccount] = useState(false);

  const formatNaira = (amount) =>
    new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0 }).format(amount);

  useEffect(() => {
    axiosInstance.get(`/api/settings/public`)
      .then((res) => {
        if (res.data?.settings?.vendorRegistration) {
          setStudentFee(res.data.settings.vendorRegistration.studentFee || 5000);
          setExternalFee(res.data.settings.vendorRegistration.externalFee || 15000);
        }
      })
      .catch(() => {});

    // Fetch banks
    axiosInstance.get(`/api/paystack/banks`)
      .then((res) => {
        if (res.data?.success) setBanks(res.data.data);
      })
      .catch(() => toast.error("Could not load bank list"));
  }, []);

  // Debounced Account Resolution
  useEffect(() => {
    if (accountNumber.length === 10 && bankCode) {
      const selectedBank = banks.find(b => b.code === bankCode);
      if (selectedBank) setBankName(selectedBank.name);

      setResolvingAccount(true);
      setAccountName("");
      
      const timeoutId = setTimeout(() => {
        axiosInstance.get(`/api/paystack/resolve-account?account_number=${accountNumber}&bank_code=${bankCode}`)
          .then((res) => {
            if (res.data?.success) {
              setAccountName(res.data.data.account_name);
              toast.success("Account verified!");
            }
          })
          .catch((err) => {
            setAccountName("");
            toast.error(err.response?.data?.error || "Invalid account number");
          })
          .finally(() => setResolvingAccount(false));
      }, 500); // 500ms debounce

      return () => clearTimeout(timeoutId);
    } else {
      setAccountName("");
    }
  }, [accountNumber, bankCode, banks]);

  const handleFileChange = (e, setFile, setPreview) => {
    const file = e.target.files[0];
    if (!file) return;
    const allowed = ["image/jpeg", "image/png", "image/jpg", "image/webp", "application/pdf"];
    if (!allowed.includes(file.type)) {
      toast.error("Only JPG, PNG, WEBP, or PDF.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Max 5MB.");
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
  const { user } = useUser();

  useEffect(() => {
    if (user?.primaryEmailAddress?.emailAddress) {
      setEmail(user.primaryEmailAddress.emailAddress);
    }
    if (userInfo?.phoneNumber) {
      setPhoneNumber(userInfo.phoneNumber);
    }
  }, [user, userInfo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isSignedIn) {
      toast.error("Please sign in first.");
      router.push("/user/login");
      return;
    }
    if (!userInfo?.phoneNumber) {
      toast.error("Please add your phone number in your profile before applying.");
      return;
    }
    
    // Enforce Clerk Email Verification
    const isVerified = user?.primaryEmailAddress?.verification?.status === "verified";
    if (!isVerified) {
      toast.error("Please verify your email address in your profile before applying.");
      return;
    }

    if (vendorType === "student" && !idCardFile) {
      toast.error("Student ID required.");
      return;
    }
    if (vendorType === "external" && !govIdFile) {
      toast.error("Government ID required.");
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
    formData.append("applicationNote", applicationNote);
    formData.append("bankName", bankName);
    formData.append("bankCode", bankCode);
    formData.append("accountNumber", accountNumber);
    formData.append("accountName", accountName);

    try {
      const token = await getToken();
      const applyRes = await axiosInstance.post(
        `/api/vendors/apply`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      if (applyRes.data.success && applyRes.data.vendorId) {
        setStep(2);
      } else {
        toast.error(applyRes.data.error || "Registration failed.");
        setLoading(false);
      }
    } catch (error) {
      toast.error(error.response?.data?.error || error.response?.data?.message || "Something went wrong.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-0.5 sm:p-4 md:p-8 relative">
      {/* Back to Home Button - absolute positioned top-left for md+, relative above for mobile */}
      <Link 
        href="/" 
        className="absolute top-4 left-4 md:top-8 md:left-8 flex items-center text-gray-600 hover:text-blue-600 transition-colors font-medium text-sm md:text-xs md:text-sm"
      >
        <ArrowLeft className="w-5 md:w-4 h-5 md:h-4 mr-1 md:w-5 md:h-5 md:mr-2" />
        Back to Home
      </Link>

      <div className="w-full max-w-2xl mt-8 md:mt-0">
        <div className="text-center mb-1 sm:mb-3 md:mb-4">
          <h2 className="text-[10px] sm:text-lg md:text-2xl font-bold text-gray-900">Become a Vendor</h2>
          <p className="text-[8px] sm:text-xs md:text-sm text-gray-400">Join AbuadSupply marketplace</p>
        </div>

        {/* Step 0: Vendor Type Selection */}
        {step === 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-0.5 sm:gap-3 md:gap-4">
            <Card
              onClick={() => selectVendorType("student")}
              className="cursor-pointer transition-all hover:shadow hover:border-blue-500 border-2 border-transparent group"
            >
              <CardContent className="p-2 sm:p-4 md:p-6 flex flex-col items-center text-center">
                <div className="w-8 h-8 sm:w-12 sm:h-12 md:w-16 md:h-16 bg-blue-50 rounded-full flex items-center justify-center mb-1 sm:mb-2 md:mb-3 group-hover:bg-blue-100 transition-colors">
                  <GraduationCap className="text-blue-600 w-5 md:w-4 h-5 md:h-4 sm:w-6 sm:h-6 md:w-8 md:h-8" />
                </div>
                <h3 className="text-[9px] sm:text-lg md:text-xl font-bold text-gray-900">Student</h3>
                <p className="text-[7px] sm:text-xs md:text-sm text-gray-400">For ABUAD students</p>
                <span className="text-sm md:text-xs sm:text-base md:text-xl font-bold text-green-600 mt-2">Free</span>
              </CardContent>
            </Card>

            <Card
              onClick={() => selectVendorType("external")}
              className="cursor-pointer transition-all hover:shadow hover:border-indigo-500 border-2 border-transparent group"
            >
              <CardContent className="p-2 sm:p-4 md:p-6 flex flex-col items-center text-center">
                <div className="w-8 h-8 sm:w-12 sm:h-12 md:w-16 md:h-16 bg-indigo-50 rounded-full flex items-center justify-center mb-1 sm:mb-2 md:mb-3 group-hover:bg-indigo-100 transition-colors">
                  <Store className="text-indigo-600 w-5 md:w-4 h-5 md:h-4 sm:w-6 sm:h-6 md:w-8 md:h-8" />
                </div>
                <h3 className="text-[9px] sm:text-lg md:text-xl font-bold text-gray-900">External</h3>
                <p className="text-[7px] sm:text-xs md:text-sm text-gray-400">Businesses & non-students</p>
                <span className="text-sm md:text-xs sm:text-base md:text-xl font-bold text-green-600 mt-2">Free</span>
              </CardContent>
            </Card>

            <div className="md:col-span-2 text-center mt-0.5 sm:mt-2 md:mt-3">
              <p className="text-[7px] sm:text-xs md:text-sm text-gray-400">
                Already have a store? <Link href="/vendor/login" className="text-blue-600 font-medium hover:underline">Sign in</Link>
              </p>
            </div>
          </div>
        )}

        {/* Step 1: Application Form */}
        {step === 1 && (
          <Card className="border-0 shadow-sm rounded-lg sm:rounded-xl">
            <CardHeader className="p-1.5 sm:p-4 md:p-6 flex flex-row items-center justify-between pb-0 sm:pb-2 md:pb-4">
              <CardTitle className="text-[9px] sm:text-base md:text-xl font-bold">
                {vendorType === "student" ? "Student Application" : "External Application"}
              </CardTitle>
              <button type="button" onClick={() => setStep(0)} className="text-[7px] sm:text-xs md:text-sm text-blue-600 hover:underline">
                Change
              </button>
            </CardHeader>
            <CardContent className="p-1.5 sm:p-4 md:p-6 pt-1 sm:pt-2 md:pt-4">
              <form onSubmit={handleSubmit} className="space-y-1.5 sm:space-y-3 md:space-y-4">
                {/* Common */}
                <div className="grid grid-cols-1 gap-1 sm:gap-3 md:gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Label htmlFor="fullName" className="text-[7px] sm:text-xs md:text-sm font-medium">Full Name *</Label>
                    <Input id="fullName" type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-6 sm:h-9 md:h-10 text-[8px] sm:text-sm md:text-base px-2 md:px-1.5 sm:px-3 md:px-4 rounded sm:rounded-lg md:rounded-xl" />
                  </div>
                  <div>
                    <Label htmlFor="email" className="text-[7px] sm:text-xs md:text-sm font-medium">Email *</Label>
                    <Input id="email" type="email" required value={email} readOnly className="bg-gray-100 cursor-not-allowed h-6 sm:h-9 md:h-10 text-[8px] sm:text-sm md:text-base px-2 md:px-1.5 sm:px-3 md:px-4 rounded sm:rounded-lg md:rounded-xl" />
                    <p className="text-[6px] sm:text-[9px] md:text-[10px] text-gray-500 mt-1">Vendor access uses this same login.</p>
                  </div>
                  <div>
                    <Label htmlFor="phoneNumber" className="text-[7px] sm:text-xs md:text-sm font-medium">Phone *</Label>
                    <Input id="phoneNumber" type="tel" required value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} className="h-6 sm:h-9 md:h-10 text-[8px] sm:text-sm md:text-base px-2 md:px-1.5 sm:px-3 md:px-4 rounded sm:rounded-lg md:rounded-xl" />
                  </div>
                </div>

                <hr className="border-gray-100 sm:border-gray-200" />

                {/* Student fields */}
                {vendorType === "student" && (
                  <>
                    <div className="bg-blue-50 border border-blue-100 rounded p-1 sm:p-2 md:p-3 text-[7px] sm:text-xs md:text-sm text-blue-700">
                      🎓 Verify your ABUAD student status.
                    </div>
                    <div className="grid grid-cols-1 gap-1 sm:gap-3 md:gap-4 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="matricNumber" className="text-[7px] sm:text-xs md:text-sm font-medium">Matric No. *</Label>
                        <Input id="matricNumber" type="text" required value={matricNumber} onChange={(e) => setMatricNumber(e.target.value)} className="h-6 sm:h-9 md:h-10 text-[8px] sm:text-sm md:text-base px-2 md:px-1.5 sm:px-3 md:px-4 rounded sm:rounded-lg md:rounded-xl" />
                      </div>
                      <div>
                        <Label htmlFor="level" className="text-[7px] sm:text-xs md:text-sm font-medium">Level *</Label>
                        <Select required value={level} onValueChange={setLevel}>
                          <SelectTrigger id="level" className="h-6 sm:h-9 md:h-10 text-[8px] sm:text-sm md:text-base px-2 md:px-1.5 sm:px-3 md:px-4 rounded sm:rounded-lg md:rounded-xl">
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                          <SelectContent>
                            {["100","200","300","400","500","600","PG"].map(l => <SelectItem key={l} value={l} className="text-[8px] sm:text-sm md:text-base">{l}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="sm:col-span-2">
                        <Label htmlFor="department" className="text-[7px] sm:text-xs md:text-sm font-medium">Department *</Label>
                        <Select required value={department} onValueChange={setDepartment}>
                          <SelectTrigger id="department" className="h-6 sm:h-9 md:h-10 text-[8px] sm:text-sm md:text-base px-2 md:px-1.5 sm:px-3 md:px-4 rounded sm:rounded-lg md:rounded-xl">
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                          <SelectContent>
                            {DEPARTMENTS.map((d) => <SelectItem key={d} value={d} className="text-[8px] sm:text-sm md:text-base">{d}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="sm:col-span-2">
                        <Label className="text-[7px] sm:text-xs md:text-sm font-medium">Student ID (Front) *</Label>
                        {!idCardPreview ? (
                          <Label htmlFor="idCardFile" className="flex flex-col items-center justify-center w-full h-16 sm:h-24 md:h-32 border-2 border-dashed border-gray-300 rounded cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition">
                            <Upload className="text-gray-400 w-5 md:w-4 h-5 md:h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 mb-0.5 sm:mb-1 md:mb-2" />
                            <span className="text-[7px] sm:text-xs md:text-sm text-gray-400 font-normal">Upload ID (Image/PDF)</span>
                            <input id="idCardFile" type="file" required accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden text-base" onChange={(e) => handleFileChange(e, setIdCardFile, setIdCardPreview)} />
                          </Label>
                        ) : (
                          <div className="relative rounded overflow-hidden border border-gray-200 h-16 sm:h-24 md:h-32">
                            {idCardPreview === "PDF_DOCUMENT" ? (
                              <div className="w-full h-full bg-gray-100 flex items-center justify-center text-[8px] sm:text-xs md:text-sm text-gray-500">PDF</div>
                            ) : (
                              <>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={idCardPreview} alt="Preview" className="w-full h-full object-cover" />
                              </>
                            )}
                            <Button type="button" variant="destructive" size="sm" onClick={() => { setIdCardFile(null); setIdCardPreview(null); }} className="absolute top-0.5 right-0.5 h-5 sm:h-6 md:h-7 px-2 md:px-1 sm:px-1.5 md:px-2 text-[6px] sm:text-[8px] md:text-[10px]">✕</Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* External fields */}
                {vendorType === "external" && (
                  <>
                    <div className="grid grid-cols-1 gap-1 sm:gap-3 md:gap-4 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="businessName" className="text-[7px] sm:text-xs md:text-sm font-medium">Business Name *</Label>
                        <Input id="businessName" type="text" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="h-6 sm:h-9 md:h-10 text-[8px] sm:text-sm md:text-base px-2 md:px-1.5 sm:px-3 md:px-4 rounded sm:rounded-lg md:rounded-xl" />
                      </div>
                      <div>
                        <Label htmlFor="businessType" className="text-[7px] sm:text-xs md:text-sm font-medium">Business Type *</Label>
                        <Input id="businessType" type="text" required placeholder="e.g. Fashion" value={businessType} onChange={(e) => setBusinessType(e.target.value)} className="h-6 sm:h-9 md:h-10 text-[8px] sm:text-sm md:text-base px-2 md:px-1.5 sm:px-3 md:px-4 rounded sm:rounded-lg md:rounded-xl" />
                      </div>
                      <div className="sm:col-span-2">
                        <Label className="text-[7px] sm:text-xs md:text-sm font-medium">Government ID (NIN, DL, etc.) *</Label>
                        {!govIdPreview ? (
                          <Label htmlFor="govIdFile" className="flex flex-col items-center justify-center w-full h-16 sm:h-24 md:h-32 border-2 border-dashed border-gray-300 rounded cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 transition">
                            <Upload className="text-gray-400 w-5 md:w-4 h-5 md:h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 mb-0.5 sm:mb-1 md:mb-2" />
                            <span className="text-[7px] sm:text-xs md:text-sm text-gray-400 font-normal">Upload ID (Image/PDF)</span>
                            <input id="govIdFile" type="file" required accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden text-base" onChange={(e) => handleFileChange(e, setGovIdFile, setGovIdPreview)} />
                          </Label>
                        ) : (
                          <div className="relative rounded overflow-hidden border border-gray-200 h-16 sm:h-24 md:h-32">
                            {govIdPreview === "PDF_DOCUMENT" ? (
                              <div className="w-full h-full bg-gray-100 flex items-center justify-center text-[8px] sm:text-xs md:text-sm text-gray-500">PDF</div>
                            ) : (
                              <>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={govIdPreview} alt="Preview" className="w-full h-full object-cover" />
                              </>
                            )}
                            <Button type="button" variant="destructive" size="sm" onClick={() => { setGovIdFile(null); setGovIdPreview(null); }} className="absolute top-0.5 right-0.5 h-5 sm:h-6 md:h-7 px-2 md:px-1 sm:px-1.5 md:px-2 text-[6px] sm:text-[8px] md:text-[10px]">✕</Button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-[7px] sm:text-xs md:text-sm font-semibold text-gray-700 pt-1 sm:pt-2 md:pt-3 border-t border-gray-100">Guarantor Details</div>
                    <div className="grid grid-cols-1 gap-1 sm:gap-3 md:gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <Label htmlFor="guarantorName" className="text-[7px] sm:text-xs md:text-sm font-medium">Guarantor Full Name *</Label>
                        <Input id="guarantorName" type="text" required value={guarantorName} onChange={(e) => setGuarantorName(e.target.value)} className="h-6 sm:h-9 md:h-10 text-[8px] sm:text-sm md:text-base px-2 md:px-1.5 sm:px-3 md:px-4 rounded sm:rounded-lg md:rounded-xl" />
                      </div>
                      <div>
                        <Label htmlFor="guarantorPhone" className="text-[7px] sm:text-xs md:text-sm font-medium">Guarantor Phone *</Label>
                        <Input id="guarantorPhone" type="tel" required value={guarantorPhone} onChange={(e) => setGuarantorPhone(e.target.value)} className="h-6 sm:h-9 md:h-10 text-[8px] sm:text-sm md:text-base px-2 md:px-1.5 sm:px-3 md:px-4 rounded sm:rounded-lg md:rounded-xl" />
                      </div>
                      <div>
                        <Label htmlFor="guarantorRelationship" className="text-[7px] sm:text-xs md:text-sm font-medium">Relationship *</Label>
                        <Input id="guarantorRelationship" type="text" required placeholder="e.g. Parent" value={guarantorRelationship} onChange={(e) => setGuarantorRelationship(e.target.value)} className="h-6 sm:h-9 md:h-10 text-[8px] sm:text-sm md:text-base px-2 md:px-1.5 sm:px-3 md:px-4 rounded sm:rounded-lg md:rounded-xl" />
                      </div>
                    </div>
                  </>
                )}

                  {/* Payout Details */}
                  <hr className="border-gray-100 sm:border-gray-200 mt-2 sm:mt-4" />
                  <div className="bg-gray-50 border border-gray-100 rounded p-1 sm:p-2 md:p-3 text-[7px] sm:text-xs md:text-sm text-gray-700 mt-2 sm:mt-4">
                    <strong>Payout Details:</strong> Enter your bank details to receive payouts.
                  </div>
                  <div className="grid grid-cols-1 gap-1 sm:gap-3 md:gap-4 sm:grid-cols-2 mt-2">
                    <div>
                      <Label htmlFor="bankCode" className="text-[7px] sm:text-xs md:text-sm font-medium">Bank Name *</Label>
                      <Select required value={bankCode} onValueChange={setBankCode}>
                        <SelectTrigger id="bankCode" className="h-6 sm:h-9 md:h-10 text-[8px] sm:text-sm md:text-base px-2 md:px-1.5 sm:px-3 md:px-4 rounded sm:rounded-lg md:rounded-xl">
                          <SelectValue placeholder="Select Bank" />
                        </SelectTrigger>
                        <SelectContent>
                          {banks.map(b => <SelectItem key={b.code} value={b.code} className="text-[8px] sm:text-sm md:text-base">{b.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="sm:col-span-2">
                      <Label htmlFor="accountNumber" className="text-[7px] sm:text-xs md:text-sm font-medium">Account Number *</Label>
                      <Input id="accountNumber" type="text" maxLength="10" required value={accountNumber} onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))} className="h-6 sm:h-9 md:h-10 text-[8px] sm:text-sm md:text-base px-2 md:px-1.5 sm:px-3 md:px-4 rounded sm:rounded-lg md:rounded-xl" placeholder="10-digit account number" />
                    </div>
                    <div className="sm:col-span-2 relative">
                      <Label htmlFor="accountName" className="text-[7px] sm:text-xs md:text-sm font-medium">Account Name *</Label>
                      <div className="relative">
                        <Input id="accountName" type="text" required readOnly value={accountName} className={`h-6 sm:h-9 md:h-10 text-[8px] sm:text-sm md:text-base px-1.5 sm:px-3 md:px-4 rounded sm:rounded-lg md:rounded-xl bg-gray-100 ${resolvingAccount ? "opacity-50" : ""}`} placeholder={resolvingAccount ? "Verifying account..." : "Account name will appear here"} />
                        {resolvingAccount && <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 sm:h-4 sm:w-4 animate-spin text-gray-400" />}
                      </div>
                      <p className="text-[6px] sm:text-[10px] md:text-xs text-gray-500 mt-1">This name is verified automatically and cannot be changed manually.</p>
                    </div>
                  </div>

                <div className="grid grid-cols-1 gap-1 sm:gap-3 md:gap-4 mt-2 sm:mt-4">
                  <div className="sm:col-span-2">
                    <Label htmlFor="applicationNote" className="text-[7px] sm:text-xs md:text-sm font-medium">Why should you be a vendor? Why should we trust you? *</Label>
                    <textarea 
                      id="applicationNote" 
                      required 
                      value={applicationNote} 
                      onChange={(e) => setApplicationNote(e.target.value)} 
                      className="w-full mt-1 p-2 border border-gray-300 rounded text-[8px] sm:text-sm md:text-base min-h-[80px] text-base" 
                      placeholder="Tell us about yourself and your business plans..."
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className={`w-full h-7 sm:h-9 md:h-10 text-[8px] sm:text-sm md:text-base font-semibold ${
                    vendorType === "student" ? "bg-blue-600 hover:bg-blue-700" : "bg-indigo-600 hover:bg-indigo-700"
                  }`}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-1 h-5 md:h-4 md:h-3 w-5 md:w-4 md:w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 animate-spin" />
                      Processing...
                    </>
                  ) : `Submit Application`}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Success Message */}
        {step === 2 && (
          <Card className="border-0 shadow-sm rounded-lg sm:rounded-xl">
            <CardContent className="p-2 sm:p-4 md:p-6 text-center">
              <div className="w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-1 sm:mb-2 md:mb-3">
                <svg className="w-5 h-5 sm:w-6 sm:h-6 md:w-8 md:h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
              </div>
              <h3 className="text-[9px] sm:text-base md:text-xl font-bold text-gray-900">Application Submitted!</h3>
              <p className="text-[7px] sm:text-xs md:text-sm text-gray-600 mt-2">
                Your vendor application has been successfully submitted for review. You will receive an email once it is approved.
              </p>
              <div className="mt-4">
                <Link href="/" className="text-blue-600 font-medium hover:underline text-sm md:text-xs sm:text-sm">Return Home</Link>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default VendorRegister;
