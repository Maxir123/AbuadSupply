/**
 * superAdminController.js
 *
 * Exclusively for /api/superadmin/* routes ([isAdmin, requireSuperAdmin]).
 * Uses shared @clerk/express client via backend/core/permissions and writes AuditLogs.
 */

const expressAsyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const { getClerkClient } = require('../core/permissions');
const { logAuditSafe } = require('../core/audit');
const Admin = require('../models/adminModel');
const PlatformBankInfo = require('../models/platformBankInfoModel');

const getErrMsg = (error, fallback = 'Request failed') =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.errors?.[0]?.longMessage ||
  error?.message ||
  fallback;

const sanitizeAdmin = (admin) => ({
  _id: admin._id,
  name: admin.name,
  email: admin.email,
  role: admin.role,
  isActive: admin.isActive,
  clerkUserId: admin.clerkUserId || null,
  createdAt: admin.createdAt,
  updatedAt: admin.updatedAt,
});

const listAdmins = expressAsyncHandler(async (req, res) => {
  const admins = await Admin.find({}).select('-password -resetPasswordToken -resetPasswordExpire');
  res.json({ success: true, admins: admins.map(sanitizeAdmin) });
});

const createAdmin = expressAsyncHandler(async (req, res) => {
  const { name, email } = req.body;

  if (!name || !email) {
    res.status(400);
    throw new Error('name and email are required');
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const existing = await Admin.findOne({ email: normalizedEmail });
  if (existing) {
    res.status(409);
    throw new Error('An admin with this email already exists');
  }

  const newAdmin = await Admin.create({
    name: String(name).trim(),
    email: normalizedEmail,
    role: 'admin',
    isActive: true,
  });

  let invitationWarning = null;
  try {
    const frontendAdminUrl =
      process.env.ADMIN_URL ||
      process.env.FRONTEND_ADMIN_URL ||
      process.env.NEXT_PUBLIC_FRONTEND_ADMIN_URL ||
      'http://localhost:3001';

    await getClerkClient().invitations.createInvitation({
      emailAddress: newAdmin.email,
      redirectUrl: `${frontendAdminUrl}/auth/login`,
      publicMetadata: { role: 'admin' },
      ignoreExisting: true,
    });
  } catch (clerkError) {
    invitationWarning =
      'Admin account created in database, but Clerk invitation failed: ' +
      getErrMsg(clerkError, 'Unknown Clerk error') +
      '. The new admin can still log in if they already have a Clerk account ' +
      'using this email address — the verified primary email will auto-bind on first sign-in.';
    console.warn('[superAdminController] Clerk invitation failed:', clerkError?.message);
  }

  await logAuditSafe({
    action: 'superadmin_create_admin',
    entity: 'Admin',
    entityId: newAdmin._id,
    performedBy: req.admin,
    req,
    description: `Created admin ${newAdmin.email}`,
    changes: { after: { name: newAdmin.name, email: newAdmin.email, role: newAdmin.role } },
  });

  res.status(201).json({
    success: true,
    message: 'Admin account created successfully',
    admin: sanitizeAdmin(newAdmin),
    ...(invitationWarning && { invitationWarning }),
  });
});

const updateAdmin = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    res.status(400);
    throw new Error('Invalid admin ID');
  }

  const { name, email, role } = req.body;
  const admin = await Admin.findById(id);
  if (!admin) {
    res.status(404);
    throw new Error('Admin not found');
  }

  if (
    role === 'admin' &&
    admin.role === 'superadmin' &&
    String(admin._id) === String(req.admin._id)
  ) {
    res.status(400);
    throw new Error('You cannot demote yourself');
  }

  if (role === 'admin' && admin.role === 'superadmin') {
    const superAdminCount = await Admin.countDocuments({ role: 'superadmin', isActive: true });
    if (superAdminCount <= 1) {
      res.status(400);
      throw new Error('Cannot demote: at least one active superadmin must remain');
    }
  }

  const before = { name: admin.name, email: admin.email, role: admin.role };

  if (name !== undefined) admin.name = String(name).trim();
  if (email !== undefined) admin.email = String(email).toLowerCase().trim();
  if (role !== undefined) {
    if (!['admin', 'superadmin'].includes(role)) {
      res.status(400);
      throw new Error("role must be 'admin' or 'superadmin'");
    }
    admin.role = role;
  }

  await admin.save();

  await logAuditSafe({
    action: 'superadmin_update_admin',
    entity: 'Admin',
    entityId: admin._id,
    performedBy: req.admin,
    req,
    description: `Updated admin ${admin.email}`,
    changes: { before, after: { name: admin.name, email: admin.email, role: admin.role } },
  });

  res.json({
    success: true,
    message: 'Admin updated successfully',
    admin: sanitizeAdmin(admin),
  });
});

const deactivateAdmin = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    res.status(400);
    throw new Error('Invalid admin ID');
  }

  const admin = await Admin.findById(id);
  if (!admin) {
    res.status(404);
    throw new Error('Admin not found');
  }

  if (String(admin._id) === String(req.admin._id)) {
    res.status(400);
    throw new Error('You cannot deactivate your own account');
  }

  if (admin.role === 'superadmin') {
    const activeSuperAdminCount = await Admin.countDocuments({
      role: 'superadmin',
      isActive: true,
    });
    if (activeSuperAdminCount <= 1) {
      res.status(400);
      throw new Error('Cannot deactivate: at least one active superadmin must remain');
    }
  }

  admin.isActive = false;
  await admin.save();

  await logAuditSafe({
    action: 'superadmin_deactivate_admin',
    entity: 'Admin',
    entityId: admin._id,
    performedBy: req.admin,
    req,
    description: `Deactivated admin ${admin.email}`,
    changes: { before: { isActive: true }, after: { isActive: false } },
  });

  res.json({ success: true, message: 'Admin account deactivated', adminId: id });
});

const getPlatformBankInfo = expressAsyncHandler(async (req, res) => {
  const info = await PlatformBankInfo.findOne({ singleton: 'platform' }).populate(
    'updatedBy',
    'name email'
  );
  res.json({ success: true, bankInfo: info || null });
});

const upsertPlatformBankInfo = expressAsyncHandler(async (req, res) => {
  const { bankName, accountNumber, accountHolderName, bankCode } = req.body;

  if (!bankName || !accountNumber || !accountHolderName) {
    res.status(400);
    throw new Error('bankName, accountNumber, and accountHolderName are required');
  }

  const info = await PlatformBankInfo.findOneAndUpdate(
    { singleton: 'platform' },
    {
      $set: {
        bankName: String(bankName).trim(),
        accountNumber: String(accountNumber).trim(),
        accountHolderName: String(accountHolderName).trim(),
        bankCode: String(bankCode || '').trim(),
        updatedBy: req.admin._id,
      },
    },
    { new: true, upsert: true, runValidators: true }
  ).populate('updatedBy', 'name email');

  await logAuditSafe({
    action: 'superadmin_update_platform_bank',
    entity: 'PlatformBankInfo',
    entityId: info._id,
    performedBy: req.admin,
    req,
    description: `Updated platform settlement bank (${info.bankName})`,
  });

  res.json({
    success: true,
    message: 'Platform bank info updated successfully',
    bankInfo: info,
  });
});

module.exports = {
  listAdmins,
  createAdmin,
  updateAdmin,
  deactivateAdmin,
  getPlatformBankInfo,
  upsertPlatformBankInfo,
};
