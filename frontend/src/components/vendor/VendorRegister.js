import React, { useState, useEffect } from "react";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import { MdUpload, MdCheckCircle, MdStore } from "react-icons/md";
import { FaGraduationCap } from "react-icons/fa";
import { useRouter } from "next/router";
import { toast } from "react-toastify";
import axios from "axios";
import Link from "next/link";
import { useSelector } from "react-redux";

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
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);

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
    axios.get(`${process.env.NEXT_PUBLIC_API_URL}/api/settings/public`)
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters.");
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
    formData.append("password", password);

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
      // 1. Submit Application
      const applyRes = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/api/vendors/apply`,
        formData,
        { withCredentials: true }
      );

      if (applyRes.data.success && applyRes.data.vendorId) {
        setStep(2);
        // 2. Initiate Payment
        const payRes = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/api/vendors/apply/pay/${applyRes.data.vendorId}`,
          {},
          { withCredentials: true }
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
            <div 
              onClick={() => selectVendorType("student")}
              className="bg-white rounded-2xl p-6 shadow-sm border-2 border-transparent hover:border-blue-500 cursor-pointer transition-all hover:shadow-md flex flex-col items-center text-center group"
            >
              <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-4 group-hover:bg-blue-100 transition-colors">
                <FaGraduationCap className="text-blue-600 text-3xl" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Student Vendor</h3>
              <p className="text-gray-500 text-sm mb-4">For active ABUAD students wanting to sell on campus.</p>
              <div className="mt-auto">
                <span className="text-2xl font-bold text-gray-900">{formatNaira(studentFee)}</span>
                <span className="text-xs text-gray-500 block">one-time registration</span>
              </div>
            </div>

            {/* External Vendor Option */}
            <div 
              onClick={() => selectVendorType("external")}
              className="bg-white rounded-2xl p-6 shadow-sm border-2 border-transparent hover:border-indigo-500 cursor-pointer transition-all hover:shadow-md flex flex-col items-center text-center group"
            >
              <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mb-4 group-hover:bg-indigo-100 transition-colors">
                <MdStore className="text-indigo-600 text-3xl" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">External Vendor</h3>
              <p className="text-gray-500 text-sm mb-4">For external businesses and non-students selling to the campus community.</p>
              <div className="mt-auto">
                <span className="text-2xl font-bold text-gray-900">{formatNaira(externalFee)}</span>
                <span className="text-xs text-gray-500 block">one-time registration</span>
              </div>
            </div>
            <div className="md:col-span-2 text-center mt-4">
              <p className="text-sm text-gray-600">Already have a store? <Link href="/vendor/login" className="text-blue-600 font-medium hover:underline">Sign in</Link></p>
            </div>
          </div>
        )}

        {/* Step 1: Application Form */}
        {step === 1 && (
          <div className="bg-white py-8 px-6 shadow sm:rounded-xl sm:px-10">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">
                {vendorType === "student" ? "Student Vendor Application" : "External Vendor Application"}
              </h3>
              <button onClick={() => setStep(0)} className="text-sm text-blue-600 hover:underline">Change Type</button>
            </div>

            <form className="space-y-6" onSubmit={handleSubmit}>
              {/* Common Fields */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                  <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email Address *</label>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number *</label>
                  <input type="tel" required value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Password *</label>
                  <div className="relative">
                    <input type={visible ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)} className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                    <button type="button" className="absolute right-2 top-2 text-gray-500" onClick={() => setVisible(!visible)}>
                      {visible ? <AiOutlineEye size={20} /> : <AiOutlineEyeInvisible size={20} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password *</label>
                  <div className="relative">
                    <input type={confirmVisible ? "text" : "password"} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                    <button type="button" className="absolute right-2 top-2 text-gray-500" onClick={() => setConfirmVisible(!confirmVisible)}>
                      {confirmVisible ? <AiOutlineEye size={20} /> : <AiOutlineEyeInvisible size={20} />}
                    </button>
                  </div>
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
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Matric Number *</label>
                      <input type="text" required value={matricNumber} onChange={(e) => setMatricNumber(e.target.value)} className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Level *</label>
                      <select required value={level} onChange={(e) => setLevel(e.target.value)} className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-white focus:ring-blue-500 focus:border-blue-500 sm:text-sm">
                        <option value="">Select Level</option>
                        {["100","200","300","400","500","600","PG"].map(l => <option key={l} value={l}>{l}</option>)}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Department *</label>
                      <select required value={department} onChange={(e) => setDepartment(e.target.value)} className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-white focus:ring-blue-500 focus:border-blue-500 sm:text-sm">
                        <option value="">Select your department</option>
                        {DEPARTMENTS.map((dept) => <option key={dept} value={dept}>{dept}</option>)}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Student ID Card (Front) *</label>
                      {!idCardPreview ? (
                        <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition">
                          <MdUpload size={28} className="text-gray-400 mb-2" />
                          <span className="text-sm text-gray-500">Upload ID card (Image or PDF)</span>
                          <input type="file" required accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={(e) => handleFileChange(e, setIdCardFile, setIdCardPreview)} />
                        </label>
                      ) : (
                        <div className="relative rounded-lg overflow-hidden border border-gray-200">
                          {idCardPreview === "PDF_DOCUMENT" ? (
                            <div className="w-full h-32 bg-gray-100 flex items-center justify-center text-gray-500 font-medium">PDF Document Selected</div>
                          ) : (
                            <img src={idCardPreview} alt="Preview" className="w-full h-32 object-cover" />
                          )}
                          <button type="button" onClick={() => { setIdCardFile(null); setIdCardPreview(null); }} className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded-md">Remove</button>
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
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Business Name *</label>
                      <input type="text" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Business Type *</label>
                      <input type="text" required placeholder="e.g. Fashion, Electronics" value={businessType} onChange={(e) => setBusinessType(e.target.value)} className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Government ID (NIN, Driver&apos;s License, etc.) *</label>
                      {!govIdPreview ? (
                        <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 transition">
                          <MdUpload size={28} className="text-gray-400 mb-2" />
                          <span className="text-sm text-gray-500">Upload Government ID (Image or PDF)</span>
                          <input type="file" required accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={(e) => handleFileChange(e, setGovIdFile, setGovIdPreview)} />
                        </label>
                      ) : (
                        <div className="relative rounded-lg overflow-hidden border border-gray-200">
                          {govIdPreview === "PDF_DOCUMENT" ? (
                            <div className="w-full h-32 bg-gray-100 flex items-center justify-center text-gray-500 font-medium">PDF Document Selected</div>
                          ) : (
                            <img src={govIdPreview} alt="Preview" className="w-full h-32 object-cover" />
                          )}
                          <button type="button" onClick={() => { setGovIdFile(null); setGovIdPreview(null); }} className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded-md">Remove</button>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <h4 className="font-semibold text-gray-800 text-md pt-2 border-t mt-4">Guarantor Details</h4>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Guarantor Full Name *</label>
                      <input type="text" required value={guarantorName} onChange={(e) => setGuarantorName(e.target.value)} className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Guarantor Phone *</label>
                      <input type="tel" required value={guarantorPhone} onChange={(e) => setGuarantorPhone(e.target.value)} className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Relationship *</label>
                      <input type="text" required placeholder="e.g. Parent, Sibling" value={guarantorRelationship} onChange={(e) => setGuarantorRelationship(e.target.value)} className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
                    </div>
                  </div>
                </>
              )}

              <div className="pt-4">
                <button 
                  type="submit" 
                  disabled={loading} 
                  className={`w-full flex justify-center items-center py-3 px-4 rounded-md shadow-sm text-sm font-medium text-white transition disabled:opacity-60 
                    ${vendorType === "student" ? "bg-blue-600 hover:bg-blue-700" : "bg-indigo-600 hover:bg-indigo-700"}
                  `}
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Processing...
                    </>
                  ) : `Pay ${formatNaira(vendorType === "student" ? studentFee : externalFee)} & Submit Application`}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Step 2: Payment Processing (Redirecting) */}
        {step === 2 && (
          <div className="bg-white py-12 px-6 shadow sm:rounded-xl sm:px-10 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="animate-spin h-8 w-8 text-green-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-900">Redirecting to Paystack...</h3>
            <p className="text-gray-500 text-sm mt-2">Please do not close this window.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default VendorRegister;
