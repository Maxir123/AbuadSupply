const expressAsyncHandler = require("express-async-handler");
const { verifyAndCreateTransferRecipient } = require("./paystackController");
const VendorApplication = require("../models/vendorApplicationModel");
const Vendor = require("../models/vendorModel");
const User = require("../models/userModel");
const Admin = require("../models/adminModel");
const SiteSetting = require("../models/siteSettingModel");
const SubscriptionPlan = require("../models/subscriptionPlanModel");
const cloudinary = require("../utils/cloudinary");
const AuditLog = require("../models/auditLogModel");
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");
const axios = require("axios");
const { rewardVendorConversion } = require("./referralController");
const Wallet = require("../models/walletModel");
const WalletTransaction = require("../models/walletTransactionModel");
const { sendApplicationReceivedEmail, sendVendorApprovedEmail } = require("../utils/vendorEmailHelper");
const subscriptionService = require("../services/subscriptionService");

const sendEmail = require("../utils/sendEmail");
const { buildEmailTemplate } = require("../utils/emailTemplate");

// ============= SUBMIT VENDOR APPLICATION =============
const submitApplication = expressAsyncHandler(async (req, res) => {
  const { 
    vendorType = "student", name, fullName, email, password, matricNumber, 
    department, level, faculty, phoneNumber, businessName, businessType, 
    cacNumber, socialMediaUrl, guarantorName, guarantorPhone, guarantorRelationship, 
    applicationNote, bankName, bankCode, accountNumber, accountName 
  } = req.body;
  
  const finalName = fullName || name;

  if (!finalName || !phoneNumber) {
    return res.status(400).json({ error: "Name and phone number are required" });
  }

  // Ensure payout details are provided
  if (!bankName || !bankCode || !accountNumber) {
    return res.status(400).json({ error: "Bank payout details are required" });
  }

  if (vendorType === "student" && (!matricNumber || !department || !level)) {
    return res.status(400).json({ error: "Matric number, department, and level are required for students" });
  }

  if (vendorType === "external" && (!businessName || !businessType)) {
    return res.status(400).json({ error: "Business name and type are required for external vendors" });
  }

  let userId;
  if (req.user) {
    userId = req.user._id;
  } else {
    return res.status(401).json({ error: "Authentication required to apply as a vendor" });
  }

  const finalEmail = (email || req.user?.email || "").toLowerCase().trim();

  // 1. Check if a Vendor account already exists for this email or clerkUserId
  if (finalEmail || req.user?.clerkUserId) {
    const query = { $or: [] };
    if (finalEmail) query.$or.push({ email: finalEmail });
    if (req.user?.clerkUserId) query.$or.push({ clerkUserId: req.user.clerkUserId });
    
    const existingVendor = await Vendor.findOne(query);
    if (existingVendor && existingVendor.status !== "rejected") {
      return res.status(409).json({ error: "A vendor account already exists for your email or user profile." });
    }
  }

  // 2. Check for an existing VendorApplication by email OR user
  const query = { $or: [{ user: userId }] };
  if (finalEmail) {
    query.$or.push({ email: finalEmail });
  }
  
  const existingApp = await VendorApplication.findOne(query);

  if (existingApp && !["rejected", "pending_payment"].includes(existingApp.status)) {
    return res.status(409).json({ error: "An application is already in progress or approved for this email/user" });
  }

  // Upload helper
  const uploadFile = async (fileArray) => {
    if (!fileArray || fileArray.length === 0) return null;
    const file = fileArray[0];
    const uploadPromise = new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: "vendor-docs" },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      stream.end(file.buffer);
    });
    const result = await uploadPromise;
    return {
      url: result.secure_url,
      publicId: result.public_id,
      mimeType: file.mimetype,
      originalName: file.originalname,
      fileSize: file.size,
    };
  };

  const files = req.files || {};
  
  if (vendorType === "student" && !files.studentIdCard) {
    return res.status(400).json({ error: "Student ID card image is required" });
  }
  
  if (vendorType === "external" && !files.governmentId) {
    return res.status(400).json({ error: "Government ID is required for external vendors" });
  }

  const application = existingApp || new VendorApplication({ user: userId });
  
  application.vendorType = vendorType;
  application.fullName = finalName;
  application.phoneNumber = phoneNumber;
  application.email = finalEmail;

  if (vendorType === "student") {
    application.matricNumber = matricNumber;
    application.department = department;
    application.level = level;
    application.faculty = faculty;
    if (files.studentIdCard) application.studentIdCard = await uploadFile(files.studentIdCard);
    if (files.selfieHoldingId) application.selfieHoldingId = await uploadFile(files.selfieHoldingId);
  } else {
    application.businessName = businessName;
    application.businessType = businessType;
    application.cacNumber = cacNumber;
    application.socialMediaUrl = socialMediaUrl;
    application.guarantorName = req.body.guarantorName;
    application.guarantorPhone = req.body.guarantorPhone;
    application.guarantorRelationship = req.body.guarantorRelationship;
    if (files.governmentId) application.governmentId = await uploadFile(files.governmentId);
    if (files.utilityBill) application.utilityBill = await uploadFile(files.utilityBill);
    if (files.cacCertificate) application.cacCertificate = await uploadFile(files.cacCertificate);
  }
  
  if (applicationNote) {
    application.applicationNote = applicationNote;
  }

  // --- SERVER-SIDE TRUST: Re-verify Bank Account with Paystack ---
  try {
    let verifiedName = accountName; // Fallback to submitted name

    // If using test keys, skip real API call and simulate success
    if (process.env.PAYSTACK_SECRET_KEY?.startsWith("sk_test_")) {
      console.log("[Test Mode] Bypassing real Paystack bank resolution.");
      verifiedName = accountName || "Test Verified Account";
    } else {
      const paystackRes = await axios.get(`https://api.paystack.co/bank/resolve?account_number=${accountNumber}&bank_code=${bankCode}`, {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` }
      });
      verifiedName = paystackRes.data.data.account_name;
    }
    
    // Forcefully use the verified account name from Paystack (or the simulated one) instead of the client's submitted name
    application.bankName = bankName;
    application.bankCode = bankCode;
    application.accountNumber = accountNumber;
    application.accountName = verifiedName;
  } catch (error) {
    console.error("Server-Side Bank Verification Failed:", error.response?.data || error.message);
    return res.status(400).json({ error: "Bank account verification failed. Please check the account number and bank." });
  }

  application.status = "pending_verification";
  application.submittedAt = new Date();

  // Registration is currently free
  let fee = 0;
  
  application.registrationFee = {
    amount: fee,
    currency: "NGN",
    status: "paid"
  };

  await application.save();

  // ── Email: notify admin of new vendor application (fire-and-forget) ──
  const adminLink = `${process.env.FRONTEND_URL || 'http://localhost:3001'}/vendors/${application._id}`;
  const isStudent = application.vendorType === 'student';
  const appBodyHtml = `
    <p style="margin:0 0 16px;color:#374151;">A new vendor application has been submitted and is awaiting your review.</p>
    <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
      <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;width:140px;">Name</td><td style="padding:8px 0;color:#111827;font-weight:600;">${application.fullName}</td></tr>
      <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Email</td><td style="padding:8px 6px;color:#111827;">${application.email || 'Not provided'}</td></tr>
      <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Phone</td><td style="padding:8px 0;color:#111827;">${application.phoneNumber}</td></tr>
      <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Vendor Type</td><td style="padding:8px 6px;color:#111827;">${isStudent ? '🎓 Student' : '🏢 External Business'}</td></tr>
      ${isStudent ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Matric No.</td><td style="padding:8px 0;color:#111827;">${application.matricNumber || '—'}</td></tr>
      <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Department</td><td style="padding:8px 6px;color:#111827;">${application.department || '—'}</td></tr>
      <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Level</td><td style="padding:8px 0;color:#111827;">${application.level || '—'}</td></tr>` : `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Business Name</td><td style="padding:8px 0;color:#111827;">${application.businessName || '—'}</td></tr>
      <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Business Type</td><td style="padding:8px 6px;color:#111827;">${application.businessType || '—'}</td></tr>`}
      <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Reg. Fee</td><td style="padding:8px 6px;color:#111827;">₦${application.registrationFee?.amount?.toLocaleString() || '—'}</td></tr>
    </table>
    <a href="${adminLink}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">Review Application →</a>
  `;
  const superAdmins = await Admin.find({ role: "superadmin" }).select("email");
  const adminEmails = superAdmins.map(admin => admin.email).filter(Boolean);
  
  if (adminEmails.length > 0) {
    adminEmails.forEach(adminEmail => {
      sendEmail({
        to: adminEmail,
        subject: `New Vendor Application: ${application.fullName} (${isStudent ? 'Student' : 'External'})`,
        html: buildEmailTemplate({ title: 'New Vendor Application', body: appBodyHtml, preheader: `${application.fullName} has applied to become a vendor on AbuadSupply.` }),
      });
    });
  } else if (process.env.ADMIN_EMAIL) {
    // Fallback if no superadmins exist yet
    sendEmail({
      to: process.env.ADMIN_EMAIL,
      subject: `New Vendor Application: ${application.fullName} (${isStudent ? 'Student' : 'External'})`,
      html: buildEmailTemplate({ title: 'New Vendor Application', body: appBodyHtml, preheader: `${application.fullName} has applied to become a vendor on AbuadSupply.` }),
    });
  }

  // --- NEW: Notify the Vendor that their application was received ---
  sendApplicationReceivedEmail(application.email, application.fullName).catch(err => console.error(err));
  
  // ────────────────────────────────────────────────────────────────────────────

  await AuditLog.create({
    action: "vendor_application_submitted",
    entity: "VendorApplication",
    entityId: application._id,
    performedBy: { type: "user", id: userId, name: finalName },
    description: `Vendor application submitted by ${finalName} (${vendorType})`,
  });

  res.status(201).json({
    success: true,
    message: "Application submitted successfully.",
    vendorId: userId,
    application: {
      _id: application._id,
      status: application.status,
      vendorType: application.vendorType,
      registrationFee: application.registrationFee,
      fullName: application.fullName,
    },
  });
});

// ============= GET APPLICATION STATUS =============
const getApplicationStatus = expressAsyncHandler(async (req, res) => {
  const userId = req.user._id;

  let application = await VendorApplication.findOne({ user: userId }).select("-studentIdCard.url -studentIdCard.publicId");
  if (!application) {
    return res.status(200).json({ success: true, application: null, hasApplied: false });
  }

  res.status(200).json({
    success: true,
    application: {
      _id: application._id,
      status: application.status,
      fullName: application.fullName,
      matricNumber: application.matricNumber,
      department: application.department,
      phoneNumber: application.phoneNumber,
      aiVerification: application.aiVerification,
      registrationFee: application.registrationFee,
      rejectionReason: application.rejectionReason,
      statusHistory: application.statusHistory,
      submittedAt: application.submittedAt,
      reviewedAt: application.reviewedAt,
    },
    hasApplied: true,
  });
});

// ============= INITIATE REGISTRATION PAYMENT =============
const initiatePayment = expressAsyncHandler(async (req, res) => {
  const userId = req.user ? req.user._id : req.params.id;
  
  if (!userId) {
    return res.status(400).json({ error: "User ID is required" });
  }

  const application = await VendorApplication.findOne({
    user: userId,
    status: { $in: ["pending_payment", "under_review", "approved", "submitted"] },
  }).populate("user", "email");

  if (!application) {
    return res.status(400).json({ error: "No active application found" });
  }

  if (!application.user || !application.user.email) {
    return res.status(400).json({ error: "User email not found for Paystack" });
  }

  if (application.registrationFee && application.registrationFee.status === "paid") {
    return res.status(400).json({ error: "Registration fee already paid" });
  }

  // Ensure registrationFee object exists with amount
  if (!application.registrationFee || !application.registrationFee.amount) {
     application.registrationFee = { amount: 25000, currency: 'NGN', status: 'pending' };
     await application.save();
  }

  try {
    const response = await axios.post(
      "https://api.paystack.co/transaction/initialize",
      {
        email: application.user.email,
        amount: application.registrationFee.amount * 100, // to kobo
        metadata: {
          applicationId: application._id.toString(),
          userId: userId.toString(),
          type: "vendor_registration",
        },
        callback_url: `${process.env.FRONTEND_URL || "http://localhost:3000"}/vendor/pay-registration`,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
        timeout: 15000,
      }
    );

    res.status(200).json({
      success: true,
      paymentUrl: response.data.data.authorization_url,
      reference: response.data.data.reference,
    });
  } catch (error) {
    console.error("Payment initiation error:", error.message);
    res.status(500).json({ error: "Failed to initiate payment" });
  }
});

// ============= VERIFY REGISTRATION PAYMENT =============
const verifyPayment = expressAsyncHandler(async (req, res) => {
  const { reference } = req.query;

  if (!reference) {
    return res.status(400).json({ error: "Payment reference is required" });
  }

  try {
    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
        timeout: 15000,
      }
    );

    const paymentData = response.data.data;
    if (paymentData.status !== "success") {
      return res.status(400).json({ error: "Payment was not successful" });
    }

    const userId = paymentData.metadata?.userId;
    if (!userId) {
      return res.status(400).json({ error: "User ID not found in payment metadata" });
    }

    const application = await VendorApplication.findOne({
      user: userId,
    });

    if (!application) {
      return res.status(404).json({ error: "Application not found" });
    }

    application.registrationFee = {
      amount: paymentData.amount / 100,
      currency: paymentData.currency,
      paystackReference: reference,
      paidAt: new Date(),
      status: "paid",
    };

    application.status = "pending_verification";

    application.statusHistory.push({
      status: "pending_verification",
      changedBy: userId,
      changedByModel: "User",
      note: "Registration fee paid successfully",
    });

    await application.save();

    // Create audit log
    await AuditLog.create({
      action: "vendor_registration_fee_paid",
      entity: "VendorApplication",
      entityId: application._id,
      performedBy: { type: "user", id: userId },
      description: `Registration fee of ₦${paymentData.amount / 100} paid via Paystack`,
    });

    res.status(200).json({
      success: true,
      message: "Payment verified successfully. Your application is pending admin review.",
      application: {
        _id: application._id,
        status: application.status,
        registrationFee: application.registrationFee,
      },
    });
  } catch (error) {
    console.error("Payment verification error:", error.message);
    res.status(500).json({ error: "Failed to verify payment" });
  }
});

// ============= ADMIN: GET ALL APPLICATIONS =============
const adminGetApplications = expressAsyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;

  const query = {};
  if (status) query.status = status;

  const total = await VendorApplication.countDocuments(query);
  const applications = await VendorApplication.find(query)
    .populate("user", "name email avatar")
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(parseInt(limit))
    .select("-studentIdCard.publicId");
  res.status(200).json({
    success: true,
    applications,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

// ============= ADMIN: GET APPLICATION BY ID =============
const adminGetApplicationById = expressAsyncHandler(async (req, res) => {
  const application = await VendorApplication.findById(req.params.id)
    .populate("user", "name email avatar phoneNumber")
    .populate("reviewedBy", "name email");

  if (!application) {
    return res.status(404).json({ error: "Application not found" });
  }

  // Generate signed URL for secure ID access
  const signedUrl = aiVerificationService.generateSignedUrl(application.studentIdCard.url, 5);
  const appWithSecureId = application.toObject();
  appWithSecureId.studentIdCard.signedUrl = signedUrl.url;
  appWithSecureId.studentIdCard.expiresAt = new Date(signedUrl.expires);

  res.status(200).json({ success: true, application: appWithSecureId });
});

// ============= ADMIN: APPROVE APPLICATION =============
const adminApproveApplication = expressAsyncHandler(async (req, res) => {
  const application = await VendorApplication.findById(req.params.id).populate("user");
  if (!application) {
    return res.status(404).json({ error: "Application not found" });
  }

  if (application.status === "approved") {
    return res.status(400).json({ error: `Application is already approved` });
  }

  if (application.registrationFee.status !== "paid") {
    return res.status(400).json({ error: "Registration fee not yet paid" });
  }

  // Fetch the user to get their clerkUserId and password (for migration safety)
  const user = await User.findById(application.user._id).select("+password");

  // Create Paystack Transfer Recipient
  let recipientCode = "";
  if (application.accountNumber && application.bankCode) {
    recipientCode = await verifyAndCreateTransferRecipient(
      application.accountName, 
      application.accountNumber, 
      application.bankCode
    ) || "";
  }

  // Create vendor account
  const vendor = await Vendor.create({
    clerkUserId: user.clerkUserId,
    vendorType: application.vendorType,
    name: application.businessName || application.fullName,
    email: application.user?.email || application.email,
    phoneNumber: application.phoneNumber,
    matricNumber: application.matricNumber,
    department: application.department,
    level: application.level,
    faculty: application.faculty,
    businessName: application.businessName,
    businessType: application.businessType,
    cacNumber: application.cacNumber,
    socialMediaUrl: application.socialMediaUrl,
    studentIdCard: application.studentIdCard,
    selfieHoldingId: application.selfieHoldingId,
    governmentId: application.governmentId,
    utilityBill: application.utilityBill,
    cacCertificate: application.cacCertificate,
    guarantorName: application.guarantorName,
    guarantorPhone: application.guarantorPhone,
    guarantorRelationship: application.guarantorRelationship,
    bankName: application.bankName,
    bankCode: application.bankCode,
    accountNumber: application.accountNumber,
    accountName: application.accountName,
    recipientCode: recipientCode,
    status: "approved",
    registrationFeePaid: true,
    isVerified: true,
  });

  // Copy the hashed password directly to avoid double-hashing (migration safety)
  if (user.password) {
    await Vendor.updateOne({ _id: vendor._id }, { $set: { password: user.password } });
  }

  // Update application
  application.status = "approved";
  application.reviewedBy = req.admin._id;
  application.reviewedAt = new Date();
  application.statusHistory.push({
    status: "approved",
    changedBy: req.admin._id,
    changedByModel: "Admin",
    note: req.body.note || "Application approved manually",
  });
  await application.save();

  // Update user role
  await User.findByIdAndUpdate(application.user._id, { role: "vendor" });

  // --- NEW: Automatically provision FREE subscription ---
  try {
    await subscriptionService.ensureFreeSubscription(vendor._id);
  } catch (subErr) {
    console.error("Failed to provision free subscription during approval:", subErr);
    // Non-fatal, admin can still approve them
  }

  // 🎁 Referral reward: if this user was referred, credit the referrer 🎁
  await rewardVendorConversion(application.user._id);


  await AuditLog.create({
    action: "vendor_application_approved",
    entity: "VendorApplication",
    entityId: application._id,
    performedBy: { type: "admin", id: req.admin._id, email: req.admin.email },
    description: `Vendor application approved for ${application.fullName}`,
    changes: { after: { vendorId: vendor._id } },
  });

  // --- NEW: Send Vendor Approved Email ---
  const emailToSend = vendor.email || application.email || application.user?.email;
  if (emailToSend) {
    sendVendorApprovedEmail(emailToSend, vendor.name).catch(err => console.error(err));
  }

  res.status(200).json({
    success: true,
    message: "Vendor application approved successfully",
    vendor: {
      _id: vendor._id,
      name: vendor.name,
      email: vendor.email,
      status: vendor.status,
    },
  });
});

// ============= ADMIN: REJECT APPLICATION =============
const adminRejectApplication = expressAsyncHandler(async (req, res) => {
  const { reason } = req.body;
  if (!reason) {
    return res.status(400).json({ error: "Rejection reason is required" });
  }

  const application = await VendorApplication.findById(req.params.id);
  if (!application) {
    return res.status(404).json({ error: "Application not found" });
  }

  application.status = "rejected";
  application.rejectionReason = reason;
  application.reviewedBy = req.admin._id;
  application.reviewedAt = new Date();
  application.statusHistory.push({
    status: "rejected",
    changedBy: req.admin._id,
    changedByModel: "Admin",
    note: reason,
  });
  await application.save();

  // Audit log
  await AuditLog.create({
    action: "vendor_application_rejected",
    entity: "VendorApplication",
    entityId: application._id,
    performedBy: { type: "admin", id: req.admin._id },
    description: `Vendor application rejected for ${application.fullName}. Reason: ${reason}`,
    changes: { after: { rejectionReason: reason } },
  });

  res.status(200).json({
    success: true,
    message: "Application rejected",
  });
});

// ============= ADMIN: VIEW STUDENT ID SECURELY =============
const adminViewStudentId = expressAsyncHandler(async (req, res) => {
  const application = await VendorApplication.findById(req.params.id);
  if (!application) {
    return res.status(404).json({ error: "Application not found" });
  }

  const filePath = path.join(__dirname, "..", application.studentIdCard.url);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: "ID card file not found" });
  }

  // Audit log
  await AuditLog.create({
    action: "student_id_viewed",
    entity: "VendorApplication",
    entityId: application._id,
    performedBy: { type: "admin", id: req.admin._id },
    description: "Admin viewed student ID card",
  });

  res.sendFile(filePath);
});

const adminNeedsMoreInfo = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  const application = await VendorApplication.findById(id).populate("user", "name email");
  if (!application) {
    return res.status(404).json({ error: "Application not found" });
  }

  application.status = "needs_more_info";
  application.adminNotes = reason || "Please provide more information to process your application.";
  await application.save();

  await AuditLog.create({
    action: "vendor_application_needs_info",
    entity: "VendorApplication",
    entityId: application._id,
    performedBy: { type: "admin", id: req.admin._id, name: req.admin.name },
    description: `Requested more info from ${application.fullName}`,
  });

  res.json({
    success: true,
    message: "Status updated to Needs More Information",
  });
});



// ============= ADMIN: DELETE APPLICATION =============
const adminDeleteApplication = expressAsyncHandler(async (req, res) => {
  const application = await VendorApplication.findByIdAndDelete(req.params.id);
  if (!application) {
    return res.status(404).json({ error: "Application not found" });
  }

  res.status(200).json({ success: true, message: "Application deleted successfully", applicationId: req.params.id });
});

module.exports = {
  adminDeleteApplication,
  submitApplication,
  getApplicationStatus,
  initiatePayment,
  verifyPayment,
  adminGetApplications,
  adminGetApplicationById,
  adminApproveApplication,
  adminRejectApplication,
  adminNeedsMoreInfo,
  adminViewStudentId,
};
