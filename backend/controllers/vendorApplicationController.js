const expressAsyncHandler = require("express-async-handler");
const VendorApplication = require("../models/vendorApplicationModel");
const Vendor = require("../models/vendorModel");
const User = require("../models/userModel");
const aiVerificationService = require("../services/aiVerificationService");
const AuditLog = require("../models/auditLogModel");
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");
const axios = require("axios");

// ============= SUBMIT VENDOR APPLICATION =============
const submitApplication = expressAsyncHandler(async (req, res) => {
  const { fullName, matricNumber, department, phoneNumber } = req.body;
  const userId = req.user._id;

  // Validate required fields
  if (!fullName || !matricNumber || !department || !phoneNumber) {
    return res.status(400).json({ error: "All fields are required" });
  }

  // Check existing application
  const existing = await VendorApplication.findOne({ user: userId });
  if (existing && ["submitted", "under_review", "approved"].includes(existing.status)) {
    return res.status(400).json({ error: "You already have a pending or approved application" });
  }

  // Check if ID image was uploaded
  if (!req.file) {
    return res.status(400).json({ error: "Student ID card image is required" });
  }

  // Save uploaded ID
  const fileName = `vendor-id-${userId}-${Date.now()}${path.extname(req.file.originalname)}`;
  const uploadDir = path.join(__dirname, "../uploads/vendor-ids");
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const filePath = path.join(uploadDir, fileName);
  await sharp(req.file.buffer).jpeg({ quality: 85 }).toFile(filePath);

  const idCardUrl = `/uploads/vendor-ids/${fileName}`;

  // Create or update application
  let application;
  if (existing) {
    application = existing;
  } else {
    application = new VendorApplication({ user: userId });
  }

  application.fullName = fullName;
  application.matricNumber = matricNumber;
  application.department = department;
  application.phoneNumber = phoneNumber;
  application.studentIdCard = {
    url: idCardUrl,
    publicId: fileName,
    mimeType: req.file.mimetype,
    originalName: req.file.originalname,
    fileSize: req.file.size,
  };
  application.status = "submitted";
  application.submittedAt = new Date();

  // Run AI verification asynchronously
  application.aiVerification.status = "processing";
  await application.save();

  // Audit log
  await AuditLog.create({
    action: "vendor_application_submitted",
    entity: "VendorApplication",
    entityId: application._id,
    performedBy: { type: "user", id: userId, name: fullName },
    description: `Vendor application submitted by ${fullName} (${matricNumber})`,
  });

  // Run AI verification (non-blocking - will update application)
  aiVerificationService
    .verifyStudentId(filePath, matricNumber)
    .then(async (result) => {
      application.aiVerification = { ...application.aiVerification.toObject(), ...result };
      application.status = "under_review";
      await application.save();

      // Audit log
      await AuditLog.create({
        action: "vendor_ai_verification_completed",
        entity: "VendorApplication",
        entityId: application._id,
        performedBy: { type: "system" },
        description: `AI verification completed. Confidence: ${result.confidenceScore}%. Matric match: ${result.matricNumberMatch}`,
        changes: { after: result },
      });
    })
    .catch(async (err) => {
      application.aiVerification.status = "failed";
      application.aiVerification.errors.push({ message: err.message, code: "ASYNC_ERROR" });
      await application.save();
    });

  res.status(201).json({
    success: true,
    message: "Application submitted successfully. Your ID is being verified.",
    application: {
      _id: application._id,
      status: application.status,
      fullName: application.fullName,
      matricNumber: application.matricNumber,
      department: application.department,
      submittedAt: application.submittedAt,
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
  const userId = req.user._id;
  const application = await VendorApplication.findOne({
    user: userId,
    status: { $in: ["under_review", "approved"] },
  });

  if (!application) {
    return res.status(400).json({ error: "No active application found" });
  }

  if (application.registrationFee.status === "paid") {
    return res.status(400).json({ error: "Registration fee already paid" });
  }

  try {
    const response = await axios.post(
      "https://api.paystack.co/transaction/initialize",
      {
        email: req.user.email,
        amount: application.registrationFee.amount * 100, // to kobo
        metadata: {
          applicationId: application._id.toString(),
          userId: userId.toString(),
          type: "vendor_registration",
        },
        callback_url: `${process.env.FRONTEND_URL || "http://localhost:3000"}/vendor/verify-payment`,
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
  const userId = req.user._id;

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

    application.statusHistory.push({
      status: "fee_paid",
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

  if (application.status !== "under_review") {
    return res.status(400).json({ error: `Cannot approve application with status "${application.status}"` });
  }

  if (application.registrationFee.status !== "paid") {
    return res.status(400).json({ error: "Registration fee not yet paid" });
  }

  // Determine if vendor is AI verified
  const isVerified = 
    application.aiVerification && 
    application.aiVerification.confidenceScore >= 50 && 
    application.aiVerification.matricNumberMatch;

  // Create vendor account
  const vendor = await Vendor.create({
    name: application.fullName,
    email: application.user.email,
    password: crypto.randomBytes(16).toString("hex"), // temporary, vendor will set password
    phoneNumber: application.phoneNumber,
    matricNumber: application.matricNumber,
    department: application.department,
    studentIdCard: application.studentIdCard,
    status: "approved",
    registrationFeePaid: true,
    isVerified: isVerified,
  });

  // Update application
  application.status = "approved";
  application.reviewedBy = req.admin._id;
  application.reviewedAt = new Date();
  application.statusHistory.push({
    status: "approved",
    changedBy: req.admin._id,
    changedByModel: "Admin",
    note: req.body.note || "Application approved",
  });
  await application.save();

  // Update user role
  await User.findByIdAndUpdate(application.user._id, { role: "vendor" });

  // Audit log
  await AuditLog.create({
    action: "vendor_application_approved",
    entity: "VendorApplication",
    entityId: application._id,
    performedBy: { type: "admin", id: req.admin._id, email: req.admin.email },
    description: `Vendor application approved for ${application.fullName} (${application.matricNumber})`,
    changes: { after: { vendorId: vendor._id } },
  });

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

module.exports = {
  submitApplication,
  getApplicationStatus,
  initiatePayment,
  verifyPayment,
  adminGetApplications,
  adminGetApplicationById,
  adminApproveApplication,
  adminRejectApplication,
  adminViewStudentId,
};
