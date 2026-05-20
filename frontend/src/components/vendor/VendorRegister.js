import React, { useState } from "react";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import { MdUpload, MdCheckCircle } from "react-icons/md";
import { useRouter } from "next/router";
import { toast } from "react-toastify";
import { useDispatch } from "react-redux";
import axios from "axios";

import { registerVendor } from "@/redux/slices/vendorSlice";

// ─── Steps ────────────────────────────────────
const STEPS = ["Account Details", "Student Verification", "Pay & Submit"];

// ─── Department list ──────────────────────────
const DEPARTMENTS = [
  "Accounting",
  "Architecture",
  "Banking and Finance",
  "Biochemistry",
  "Business Administration",
  "Chemical Engineering",
  "Civil Engineering",
  "Computer Engineering",
  "Computer Science",
  "Economics",
  "Electrical Engineering",
  "Estate Management",
  "Information Technology",
  "Law",
  "Mass Communication",
  "Mechanical Engineering",
  "Medicine and Surgery",
  "Nursing Science",
  "Petroleum Engineering",
  "Pharmacy",
  "Political Science",
  "Public Health",
  "Software Engineering",
];

const REGISTRATION_FEE = 25000; // ₦25,000

const VendorRegister = () => {
  const router = useRouter();
  const dispatch = useDispatch();

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);

  // Step 1 — Account Details
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);

  // Step 2 — Student Verification
  const [matricNumber, setMatricNumber] = useState("");
  const [department, setDepartment] = useState("");
  const [idCardFile, setIdCardFile] = useState(null);
  const [idCardPreview, setIdCardPreview] = useState(null);

  // After registration — for payment step
  const [vendorId, setVendorId] = useState(null);

  // ── Helpers ────────────────────────────────
  const formatNaira = (amount) =>
    new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    }).format(amount);

  const handleIdCardChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const allowed = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
    if (!allowed.includes(file.type)) {
      toast.error("Only JPG, PNG, or WEBP images are accepted.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File size must be under 5MB.");
      return;
    }
    setIdCardFile(file);
    setIdCardPreview(URL.createObjectURL(file));
  };

  // ── Step 1 → Step 2 ───────────────────────
  const handleNextStep = (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    setStep(1);
  };

  // ── Step 2 → Register → Step 3 ────────────
  const handleRegister = async (e) => {
    e.preventDefault();
    if (!idCardFile) {
      toast.error("Please upload your student ID card.");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("email", email);
      formData.append("phoneNumber", phoneNumber);
      formData.append("password", password);
      formData.append("matricNumber", matricNumber);
      formData.append("department", department);
      formData.append("studentIdCard", idCardFile);

      const result = await dispatch(registerVendor(formData));

      if (result.type === "vendor/registerVendor/fulfilled") {
        setVendorId(result.payload.vendorId);
        toast.success("Registration received! Proceed to pay the registration fee.");
        setStep(2);
      } else {
        toast.error(result.payload || "Registration failed. Please try again.");
      }
    } catch (error) {
      console.error("Registration error:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // ── Step 3 — Initiate Paystack Payment ────
  const handlePayment = async () => {
    if (!vendorId) {
      toast.error("Vendor ID missing. Please restart registration.");
      return;
    }
    setLoading(true);
    try {
      const { data } = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/api/vendors/${vendorId}/pay-registration`
      );
      // Redirect to Paystack payment page
      window.location.href = data.paymentUrl;
    } catch (error) {
      console.error("Payment initiation error:", error);
      toast.error(error?.response?.data?.error || "Could not initiate payment. Try again.");
    } finally {
      setLoading(false);
    }
  };

  // ── Step Indicator ─────────────────────────
  const StepIndicator = () => (
    <div className="flex items-center justify-center gap-0 mb-8">
      {STEPS.map((label, i) => (
        <React.Fragment key={label}>
          <div className="flex flex-col items-center">
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all ${
                i < step
                  ? "bg-blue-600 border-blue-600 text-white"
                  : i === step
                  ? "bg-white border-blue-600 text-blue-600"
                  : "bg-white border-gray-300 text-gray-400"
              }`}
            >
              {i < step ? <MdCheckCircle size={20} /> : i + 1}
            </div>
            <span
              className={`text-xs mt-1 font-medium ${
                i === step ? "text-blue-600" : i < step ? "text-blue-500" : "text-gray-400"
              }`}
            >
              {label}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div
              className={`h-0.5 w-12 mb-5 mx-1 transition-all ${
                i < step ? "bg-blue-600" : "bg-gray-200"
              }`}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );

  // ── Render ─────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg">
        <h2 className="text-center text-3xl font-extrabold text-gray-900 mb-2">
          Become a Vendor
        </h2>
        <p className="text-center text-sm text-gray-500 mb-6">
          ABUAD students only · Verification required
        </p>

        <StepIndicator />

        <div className="bg-white py-8 px-6 shadow sm:rounded-xl sm:px-10">

          {/* ── STEP 0 — Account Details ── */}
          {step === 0 && (
            <form className="space-y-5" onSubmit={handleNextStep}>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chukwuemeka Obi"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="yourname@abuad.edu.ng"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. 08012345678"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={visible ? "text" : "password"}
                    required
                    placeholder="Min. 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  />
                  <button
                    type="button"
                    className="absolute right-2 top-2 text-gray-500"
                    onClick={() => setVisible(!visible)}
                  >
                    {visible ? <AiOutlineEye size={22} /> : <AiOutlineEyeInvisible size={22} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Confirm Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={confirmVisible ? "text" : "password"}
                    required
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  />
                  <button
                    type="button"
                    className="absolute right-2 top-2 text-gray-500"
                    onClick={() => setConfirmVisible(!confirmVisible)}
                  >
                    {confirmVisible ? <AiOutlineEye size={22} /> : <AiOutlineEyeInvisible size={22} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-blue-600 text-white py-2.5 px-4 rounded-md shadow-sm text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              >
                Continue →
              </button>

              <p className="text-center text-sm text-gray-600">
                Already have a store?{" "}
                <a href="/vendor/login" className="text-blue-600 font-medium hover:underline">
                  Sign in
                </a>
              </p>
            </form>
          )}

          {/* ── STEP 1 — Student Verification ── */}
          {step === 1 && (
            <form className="space-y-5" onSubmit={handleRegister}>
              <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-sm text-blue-700 mb-2">
                🎓 This information is used to verify your ABUAD student status.
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Matric Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 20/ENG/CS/001"
                  value={matricNumber}
                  onChange={(e) => setMatricNumber(e.target.value)}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Department <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-white focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                >
                  <option value="">Select your department</option>
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              {/* ID Card Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  ABUAD Student ID Card <span className="text-red-500">*</span>
                </label>

                {!idCardPreview ? (
                  <label
                    htmlFor="idCard"
                    className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition"
                  >
                    <MdUpload size={32} className="text-gray-400 mb-2" />
                    <span className="text-sm text-gray-500">Click to upload your ID card</span>
                    <span className="text-xs text-gray-400 mt-1">JPG, PNG or WEBP · Max 5MB</span>
                    <input
                      id="idCard"
                      type="file"
                      accept="image/jpeg,image/png,image/jpg,image/webp"
                      className="hidden"
                      onChange={handleIdCardChange}
                    />
                  </label>
                ) : (
                  <div className="relative rounded-lg overflow-hidden border border-gray-200">
                    <img
                      src={idCardPreview}
                      alt="Student ID preview"
                      className="w-full h-40 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => { setIdCardFile(null); setIdCardPreview(null); }}
                      className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded-md hover:bg-red-600"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="flex-1 border border-gray-300 text-gray-700 py-2.5 px-4 rounded-md text-sm font-medium hover:bg-gray-50 transition"
                >
                  ← Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-blue-600 text-white py-2.5 px-4 rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition"
                >
                  {loading ? "Submitting..." : "Submit Application"}
                </button>
              </div>
            </form>
          )}

          {/* ── STEP 2 — Pay Registration Fee ── */}
          {step === 2 && (
            <div className="text-center space-y-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <MdCheckCircle size={40} className="text-green-500" />
              </div>

              <div>
                <h3 className="text-xl font-bold text-gray-900">Application Submitted!</h3>
                <p className="text-gray-500 text-sm mt-1">
                  One last step — pay the vendor registration fee to complete your application.
                </p>
              </div>

              {/* Fee breakdown */}
              <div className="bg-gray-50 rounded-xl p-5 text-left space-y-3 border border-gray-100">
                <h4 className="font-semibold text-gray-700 text-sm">What happens next</h4>
                <div className="flex items-start gap-2 text-sm text-gray-600">
                  <span className="text-blue-500 font-bold mt-0.5">1.</span>
                  Pay the one-time registration fee of{" "}
                  <span className="font-semibold text-gray-900">{formatNaira(REGISTRATION_FEE)}</span>
                </div>
                <div className="flex items-start gap-2 text-sm text-gray-600">
                  <span className="text-blue-500 font-bold mt-0.5">2.</span>
                  Admin reviews your ID card and payment
                </div>
                <div className="flex items-start gap-2 text-sm text-gray-600">
                  <span className="text-blue-500 font-bold mt-0.5">3.</span>
                  Once approved, activate your monthly subscription and start selling
                </div>
              </div>

              {/* Subscription pricing reminder */}
              <div className="bg-blue-50 rounded-lg p-4 text-sm text-blue-700 border border-blue-100 text-left">
                <p className="font-semibold mb-1">📦 Subscription Pricing</p>
                <p>First 3 months: <strong>₦25,000/month</strong></p>
                <p>After 3 months: <strong>₦20,000/month</strong></p>
              </div>

              <button
                onClick={handlePayment}
                disabled={loading}
                className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-60 disabled:cursor-not-allowed text-white py-3 px-4 rounded-md text-sm font-semibold transition shadow-sm"
              >
                {loading ? "Redirecting to Paystack..." : `Pay ${formatNaira(REGISTRATION_FEE)} via Paystack`}
              </button>

              <p className="text-xs text-gray-400">
                Secured by Paystack · Your payment is protected
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VendorRegister;