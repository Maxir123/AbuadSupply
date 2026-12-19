const expressAsyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const axios = require('axios');
const cloudinary = require('../utils/cloudinary');
const VendorApplication = require('../models/vendorApplicationModel');
const Vendor = require('../models/vendorModel');
const User = require('../models/userModel');
const Admin = require('../models/adminModel');
const SubscriptionPlan = require('../models/subscriptionPlanModel');
const paystackBankService = require('../services/paystackBankService');
const subscriptionService = require('../services/subscriptionService');
const { sendApplicationReceivedEmail, sendVendorApprovedEmail } = require('../utils/vendorEmailHelper');
const sendEmail = require('../utils/sendEmail');
const { buildEmailTemplate } = require('../utils/emailTemplate');
const { escapeHtml } = require('../core/validate');
const { logAuditSafe } = require('../core/audit');
const { formatNairaFromKobo, nairaToKobo } = require('../core/money');

// ============= SUBMIT VENDOR APPLICATION =============
const submitApplication = expressAsyncHandler(async (req, res) => {
  const {
    vendorType = 'standard',
    name,
    fullName,
    email,
    phoneNumber,
    businessName,
    businessType,
    address,
    state,
    city,
    cacNumber,
    socialMediaUrl,
    guarantorName,
    guarantorPhone,
    guarantorRelationship,
    applicationNote,
    bankName,
    bankCode,
    accountNumber,
  } = req.body;

  const finalName = fullName || name;
  if (!finalName || !phoneNumber) {
    return res.status(400).json({ error: 'Name and phone number are required' });
  }

  if (!bankName || !bankCode || !accountNumber) {
    return res.status(400).json({ error: 'Bank payout details are required' });
  }

  if (!req.user?._id) {
    return res.status(401).json({ error: 'Authentication required to apply as a vendor' });
  }
  const userId = req.user._id;
  const finalEmail = String(email || req.user.email || '').toLowerCase().trim();

  // Check if a Vendor account already exists for this email or clerkUserId
  if (finalEmail || req.user?.clerkUserId) {
    const query = { $or: [] };
    if (finalEmail) query.$or.push({ email: finalEmail });
    if (req.user?.clerkUserId) query.$or.push({ clerkUserId: req.user.clerkUserId });

    const existingVendor = await Vendor.findOne(query);
    if (existingVendor && existingVendor.status !== 'rejected') {
      return res.status(409).json({ error: 'A vendor account already exists for your email or user profile.' });
    }
  }

  // Check existing VendorApplication for this user
  const appQuery = { $or: [{ user: userId }] };
  if (finalEmail) appQuery.$or.push({ email: finalEmail });
  const existingApp = await VendorApplication.findOne(appQuery);

  if (existingApp && !['rejected', 'pending_payment'].includes(existingApp.status)) {
    return res.status(409).json({ error: 'An application is already in progress or approved for this email/user' });
  }

  const uploadFile = async (fileArray) => {
    if (!fileArray || fileArray.length === 0) return null;
    const file = fileArray[0];
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'vendor-docs' },
        (error, uploadRes) => {
          if (error) reject(error);
          else resolve(uploadRes);
        }
      );
      stream.end(file.buffer);
    });
    return {
      url: result.secure_url,
      publicId: result.public_id,
      mimeType: file.mimetype,
      originalName: file.originalname,
      fileSize: file.size,
    };
  };

  const files = req.files || {};
  const application = existingApp || new VendorApplication({ user: userId });

  application.vendorType = vendorType || 'standard';
  application.fullName = String(finalName).trim();
  application.phoneNumber = String(phoneNumber).trim();
  application.email = finalEmail;

  if (businessName) application.businessName = String(businessName).trim();
  if (businessType) application.businessType = String(businessType).trim();
  if (address) application.address = String(address).trim();
  if (state) application.state = String(state).trim();
  if (city) application.city = String(city).trim();
  if (cacNumber) application.cacNumber = String(cacNumber).trim();
  if (socialMediaUrl) application.socialMediaUrl = String(socialMediaUrl).trim();
  if (guarantorName) application.guarantorName = String(guarantorName).trim();
  if (guarantorPhone) application.guarantorPhone = String(guarantorPhone).trim();
  if (guarantorRelationship) application.guarantorRelationship = String(guarantorRelationship).trim();
  if (files.governmentId) application.governmentId = await uploadFile(files.governmentId);
  if (files.utilityBill) application.utilityBill = await uploadFile(files.utilityBill);
  if (files.cacCertificate) application.cacCertificate = await uploadFile(files.cacCertificate);
  if (applicationNote) application.applicationNote = String(applicationNote).trim();

  // Server-side Paystack bank resolution
  try {
    const resolved = await paystackBankService.resolveAccount(accountNumber, bankCode);
    application.bankName = bankName;
    application.bankCode = bankCode;
    application.accountNumber = accountNumber;
    application.accountName = resolved.account_name;
  } catch (error) {
    return res.status(400).json({
      error: 'Bank account verification failed. Please check the account number and bank.',
    });
  }

  application.status = 'pending_verification';
  application.submittedAt = new Date();

  // Registration fee in integer kobo (currently free = 0 kobo)
  application.registrationFee = {
    amount: 0,
    currency: 'NGN',
    status: 'paid',
  };

  await application.save();

  const adminBaseUrl = process.env.ADMIN_URL || process.env.FRONTEND_ADMIN_URL || 'http://localhost:3001';
  const adminLink = `${adminBaseUrl}/vendors/${application._id}`;
  const feeDisplay = application.registrationFee?.amount
    ? formatNairaFromKobo(application.registrationFee.amount)
    : 'Free';

  const appBodyHtml = `
    <p style="margin:0 0 16px;color:#374151;">A new vendor application has been submitted and is awaiting your review.</p>
    <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
      <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;width:140px;">Name</td><td style="padding:8px 0;color:#111827;font-weight:600;">${escapeHtml(application.fullName)}</td></tr>
      <tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Email</td><td style="padding:8px 6px;color:#111827;">${escapeHtml(application.email || 'Not provided')}</td></tr>
      <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Phone</td><td style="padding:8px 0;color:#111827;">${escapeHtml(application.phoneNumber)}</td></tr>
      ${application.businessName ? `<tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Store / Business</td><td style="padding:8px 6px;color:#111827;">${escapeHtml(application.businessName)}</td></tr>` : ''}
      ${application.businessType ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Category</td><td style="padding:8px 0;color:#111827;">${escapeHtml(application.businessType)}</td></tr>` : ''}
      ${(application.city || application.state) ? `<tr style="background:#f9fafb;"><td style="padding:8px 6px;color:#6b7280;font-size:14px;">Location</td><td style="padding:8px 6px;color:#111827;">${escapeHtml([application.city, application.state].filter(Boolean).join(', '))}</td></tr>` : ''}
      <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Reg. Fee</td><td style="padding:8px 0;color:#111827;">${escapeHtml(feeDisplay)}</td></tr>
    </table>
    <a href="${adminLink}" style="display:inline-block;background:#10b981;color:#ffffff;font-weight:600;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">Review Application →</a>
  `;

  const superAdmins = await Admin.find({ role: 'superadmin' }).select('email').lean();
  const adminEmails = superAdmins.map((a) => a.email).filter(Boolean);
  const targets = adminEmails.length > 0 ? adminEmails : (process.env.ADMIN_EMAIL ? [process.env.ADMIN_EMAIL] : []);

  for (const adminEmail of targets) {
    sendEmail({
      to: adminEmail,
      subject: `New Vendor Application: ${application.fullName}${application.businessName ? ` (${application.businessName})` : ''}`,
      html: buildEmailTemplate({
        title: 'New Vendor Application',
        body: appBodyHtml,
        preheader: `${escapeHtml(application.fullName)} has applied to become a vendor on AbuadSupply.`,
      }),
    }).catch((err) => console.error('[vendorApplicationController] Admin notify error:', err.message));
  }

  await sendApplicationReceivedEmail(application.email, application.fullName).catch((err) =>
    console.error('[vendorApplicationController] Vendor email error:', err.message)
  );

  await logAuditSafe({
    action: 'vendor_application_submitted',
    entity: 'VendorApplication',
    entityId: application._id,
    performedBy: { type: 'user', id: userId, email: finalEmail, name: application.fullName },
    req,
    description: `Vendor application submitted by ${application.fullName} (${application.vendorType})`,
  });

  res.status(201).json({
    success: true,
    message: 'Application submitted successfully.',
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

// ============= GET APPLICATION STATUS (self-owned) =============
const getApplicationStatus = expressAsyncHandler(async (req, res) => {
  const userId = req.user._id;
  if (req.params.id && req.params.id !== userId.toString()) {
    const ownedApp = await VendorApplication.findOne({ _id: req.params.id, user: userId }).select('_id');
    if (!ownedApp) {
      return res.status(403).json({ success: false, error: 'Forbidden: access denied to this application' });
    }
  }

  const application = await VendorApplication.findOne({ user: userId });
  if (!application) {
    return res.status(200).json({ success: true, application: null, hasApplied: false });
  }

  res.status(200).json({
    success: true,
    application: {
      _id: application._id,
      status: application.status,
      fullName: application.fullName,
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

// ============= INITIATE REGISTRATION PAYMENT (self-owned, kobo) =============
const initiatePayment = expressAsyncHandler(async (req, res) => {
  const userId = req.user?._id;
  if (!userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (req.params.id && req.params.id !== userId.toString()) {
    const ownedApp = await VendorApplication.findOne({ _id: req.params.id, user: userId }).select('_id');
    if (!ownedApp) {
      return res.status(403).json({ error: 'Forbidden: you can only initiate payment for your own application' });
    }
  }

  const application = await VendorApplication.findOne({
    user: userId,
    status: { $in: ['pending_payment', 'under_review', 'approved', 'submitted'] },
  }).populate('user', 'email');

  if (!application) {
    return res.status(400).json({ error: 'No active application found' });
  }

  if (!application.user || !application.user.email) {
    return res.status(400).json({ error: 'User email not found for Paystack' });
  }

  if (application.registrationFee?.status === 'paid') {
    return res.status(400).json({ error: 'Registration fee already paid' });
  }

  if (!application.registrationFee || !application.registrationFee.amount) {
    application.registrationFee = {
      amount: nairaToKobo(25000),
      currency: 'NGN',
      status: 'pending',
    };
    await application.save();
  }

  if (application.registrationFee.amount <= 0) {
    return res.status(400).json({ error: 'No payable registration fee is configured' });
  }

  try {
    const response = await axios.post(
      'https://api.paystack.co/transaction/initialize',
      {
        email: application.user.email,
        amount: application.registrationFee.amount, // Already integer kobo
        metadata: {
          applicationId: application._id.toString(),
          userId: userId.toString(),
          type: 'vendor_registration',
        },
        callback_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/vendor/pay-registration`,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json',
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
    console.error('Payment initiation error:', error.message);
    res.status(500).json({ error: 'Failed to initiate payment' });
  }
});

// ============= VERIFY REGISTRATION PAYMENT (strict ownership & kobo) =============
const verifyPayment = expressAsyncHandler(async (req, res) => {
  const { reference } = req.query;
  if (!reference || typeof reference !== 'string') {
    return res.status(400).json({ error: 'Payment reference is required' });
  }

  try {
    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
        timeout: 15000,
      }
    );

    const paymentData = response.data.data;
    if (paymentData.status !== 'success') {
      return res.status(400).json({ error: 'Payment was not successful' });
    }
    if (paymentData.currency !== 'NGN') {
      return res.status(400).json({ error: 'Invalid payment currency' });
    }

    const metaUserId = paymentData.metadata?.userId?.toString();
    if (!metaUserId || metaUserId !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Forbidden: payment reference does not belong to you' });
    }

    const application = await VendorApplication.findOne({ user: req.user._id });
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    if (
      application.registrationFee?.status === 'paid' &&
      application.registrationFee?.paystackReference === reference
    ) {
      return res.status(200).json({
        success: true,
        message: 'Payment already verified.',
        application: {
          _id: application._id,
          status: application.status,
          registrationFee: application.registrationFee,
        },
      });
    }

    const expectedAmountKobo = application.registrationFee?.amount || 0;
    if (expectedAmountKobo > 0 && Number(paymentData.amount) < expectedAmountKobo) {
      return res.status(400).json({ error: 'Paid amount is less than required registration fee' });
    }

    application.registrationFee = {
      amount: Number(paymentData.amount), // integer kobo
      currency: paymentData.currency,
      paystackReference: reference,
      paidAt: new Date(),
      status: 'paid',
    };

    application.status = 'pending_verification';
    application.statusHistory.push({
      status: 'pending_verification',
      changedBy: req.user._id,
      changedByModel: 'User',
      note: 'Registration fee paid successfully',
    });

    await application.save();

    await logAuditSafe({
      action: 'vendor_registration_fee_paid',
      entity: 'VendorApplication',
      entityId: application._id,
      performedBy: req.user,
      req,
      description: `Registration fee of ${formatNairaFromKobo(paymentData.amount)} paid via Paystack`,
    });

    res.status(200).json({
      success: true,
      message: 'Payment verified successfully. Your application is pending admin review.',
      application: {
        _id: application._id,
        status: application.status,
        registrationFee: application.registrationFee,
      },
    });
  } catch (error) {
    console.error('Payment verification error:', error.message);
    res.status(500).json({ error: 'Failed to verify payment' });
  }
});

// ============= ADMIN: GET ALL APPLICATIONS =============
const adminGetApplications = expressAsyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

  const query = {};
  if (status) query.status = status;

  const total = await VendorApplication.countDocuments(query);
  const applications = await VendorApplication.find(query)
    .populate('user', 'name email avatar')
    .sort({ createdAt: -1 })
    .skip((pageNum - 1) * limitNum)
    .limit(limitNum);

  res.status(200).json({
    success: true,
    applications,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

// ============= ADMIN: GET APPLICATION BY ID =============
const adminGetApplicationById = expressAsyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid application ID' });
  }
  const application = await VendorApplication.findById(req.params.id)
    .populate('user', 'name email avatar phoneNumber')
    .populate('reviewedBy', 'name email');

  if (!application) {
    return res.status(404).json({ error: 'Application not found' });
  }

  res.status(200).json({ success: true, application });
});

// ============= ADMIN: APPROVE APPLICATION =============
const adminApproveApplication = expressAsyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid application ID' });
  }

  const application = await VendorApplication.findById(req.params.id).populate('user');
  if (!application) {
    return res.status(404).json({ error: 'Application not found' });
  }

  if (application.status === 'approved') {
    return res.status(400).json({ error: 'Application is already approved' });
  }

  if (!application.user) {
    return res.status(404).json({ error: 'Associated user not found for this application' });
  }

  const user = await User.findById(application.user._id);
  if (!user) {
    return res.status(404).json({ error: 'Associated user not found in the database' });
  }

  let recipientCode = '';
  if (application.accountNumber && application.bankCode) {
    try {
      const recipient = await paystackBankService.createTransferRecipient(
        application.accountName,
        application.accountNumber,
        application.bankCode
      );
      recipientCode = recipient?.recipient_code || '';
    } catch (err) {
      console.error('Paystack recipient creation warning:', err.message);
    }
  }

  const vendorData = {
    clerkUserId: user.clerkUserId,
    vendorType: application.vendorType,
    name: application.businessName || application.fullName,
    email: application.user?.email || application.email,
    phoneNumber: application.phoneNumber,
    businessName: application.businessName,
    businessType: application.businessType,
    cacNumber: application.cacNumber,
    socialMediaUrl: application.socialMediaUrl,
    governmentId: application.governmentId,
    utilityBill: application.utilityBill,
    cacCertificate: application.cacCertificate,
    guarantorName: application.guarantorName,
    guarantorPhone: application.guarantorPhone,
    guarantorRelationship: application.guarantorRelationship,
    vendorBankInfo: {
      bankName: application.bankName,
      bankAccountNumber: application.accountNumber,
      accountHolderName: application.accountName,
      recipientCode,
    },
    bankDetails: {
      bankName: application.bankName,
      bankCode: application.bankCode,
      accountName: application.accountName,
      accountNumber: application.accountNumber,
      recipientCode,
      verified: Boolean(recipientCode),
    },
    status: 'approved',
    registrationFeePaid: true,
    isVerified: true,
  };

  if (application.address) vendorData.address = application.address;
  if (application.state) vendorData.state = application.state;
  if (application.city) vendorData.city = application.city;

  const vendor = await Vendor.create(vendorData);

  application.status = 'approved';
  application.reviewedBy = req.admin._id;
  application.reviewedAt = new Date();
  application.statusHistory.push({
    status: 'approved',
    changedBy: req.admin._id,
    changedByModel: 'Admin',
    note: req.body.note || 'Application approved manually',
  });
  await application.save();

  await User.findByIdAndUpdate(application.user._id, { role: 'vendor' });

  try {
    await subscriptionService.ensureFreeSubscription(vendor._id);
  } catch (subErr) {
    console.error('Failed to provision free subscription during approval:', subErr.message);
  }

  await logAuditSafe({
    action: 'vendor_application_approved',
    entity: 'VendorApplication',
    entityId: application._id,
    performedBy: req.admin,
    req,
    description: `Vendor application approved for ${application.fullName}`,
    changes: { after: { vendorId: vendor._id } },
  });

  const emailToSend = vendor.email || application.email || application.user?.email;
  if (emailToSend) {
    await sendVendorApprovedEmail(emailToSend, vendor.name).catch((err) =>
      console.error('[vendorApplicationController] Approval email error:', err.message)
    );
  }

  res.status(200).json({
    success: true,
    message: 'Vendor application approved successfully',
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
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid application ID' });
  }
  const { reason } = req.body;
  if (!reason) {
    return res.status(400).json({ error: 'Rejection reason is required' });
  }

  const application = await VendorApplication.findById(req.params.id);
  if (!application) {
    return res.status(404).json({ error: 'Application not found' });
  }

  application.status = 'rejected';
  application.rejectionReason = reason;
  application.reviewedBy = req.admin._id;
  application.reviewedAt = new Date();
  application.statusHistory.push({
    status: 'rejected',
    changedBy: req.admin._id,
    changedByModel: 'Admin',
    note: reason,
  });
  await application.save();

  await logAuditSafe({
    action: 'vendor_application_rejected',
    entity: 'VendorApplication',
    entityId: application._id,
    performedBy: req.admin,
    req,
    description: `Vendor application rejected for ${application.fullName}. Reason: ${reason}`,
    changes: { after: { rejectionReason: reason } },
  });

  res.status(200).json({
    success: true,
    message: 'Application rejected',
  });
});

const adminNeedsMoreInfo = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'Invalid application ID' });
  }
  const { reason } = req.body;

  const application = await VendorApplication.findById(id).populate('user', 'name email');
  if (!application) {
    return res.status(404).json({ error: 'Application not found' });
  }

  application.status = 'needs_more_info';
  application.adminNotes = reason || 'Please provide more information to process your application.';
  await application.save();

  await logAuditSafe({
    action: 'vendor_application_needs_info',
    entity: 'VendorApplication',
    entityId: application._id,
    performedBy: req.admin,
    req,
    description: `Requested more info from ${application.fullName}`,
  });

  res.json({
    success: true,
    message: 'Status updated to Needs More Information',
  });
});

// ============= ADMIN: DELETE APPLICATION =============
const adminDeleteApplication = expressAsyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid application ID' });
  }
  const application = await VendorApplication.findByIdAndDelete(req.params.id);
  if (!application) {
    return res.status(404).json({ error: 'Application not found' });
  }

  await logAuditSafe({
    action: 'vendor_application_deleted',
    entity: 'VendorApplication',
    entityId: application._id,
    performedBy: req.admin,
    req,
    description: `Deleted vendor application for ${application.fullName}`,
  });

  res.status(200).json({
    success: true,
    message: 'Application deleted successfully',
    applicationId: req.params.id,
  });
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
};
