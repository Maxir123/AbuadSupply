/**
 * superAdminController.js
 *
 * All handlers in this file are exclusively for /api/superadmin/* routes.
 * They sit behind [isAdmin, requireSuperAdmin] middleware chains, so
 * req.admin is always a verified superadmin by the time these run.
 *
 * NO existing adminController functions are modified or shared here.
 */

const expressAsyncHandler = require("express-async-handler");
const { clerkClient } = require("@clerk/clerk-sdk-node");
const Admin = require("../models/adminModel");
const PlatformBankInfo = require("../models/platformBankInfoModel");

// ─── helpers ─────────────────────────────────────────────────────────────────

const getErrMsg = (error, fallback = "Request failed") =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.errors?.[0]?.longMessage ||
  error?.message ||
  fallback;

/** Strip sensitive fields before returning admin data to the client. */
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

// ─── Admin Management ─────────────────────────────────────────────────────────

/**
 * GET /api/superadmin/admins
 * List all admin accounts (sanitized — no passwords).
 */
const listAdmins = expressAsyncHandler(async (req, res) => {
  const admins = await Admin.find({}).select("-password -resetPasswordToken -resetPasswordExpire");
  res.json({ success: true, admins: admins.map(sanitizeAdmin) });
});

/**
 * POST /api/superadmin/admins
 * Create a new admin account.
 *
 * Provisioning flow (mirrors the pattern in authMiddleware isAdmin):
 *   1. Create a Mongo Admin document (name, email, role: "admin", isActive: true).
 *      clerkUserId is intentionally left null — it will be auto-bound on first login
 *      via the isAdmin middleware's email-match fallback.
 *   2. Send a Clerk invitation to the provided email address so the new admin
 *      receives a sign-up link. On their first login, isAdmin resolves their
 *      Clerk identity to this Mongo record by email and binds clerkUserId.
 *
 * If Clerk invitation fails (e.g. the email already has a Clerk account, or
 * invitation quotas are hit), the Mongo record is still created and the error
 * is surfaced to the caller with a separate `invitationWarning` field. The
 * new admin can still log in with an existing Clerk account that uses the
 * same email — the email-match binding in isAdmin handles that case.
 */
const createAdmin = expressAsyncHandler(async (req, res) => {
  const { name, email } = req.body;

  if (!name || !email) {
    res.status(400);
    throw new Error("name and email are required");
  }

  // Guard: don't create a duplicate Mongo record
  const existing = await Admin.findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    res.status(409);
    throw new Error("An admin with this email already exists");
  }

  // Step 1 — create the Mongo record (role always starts as "admin")
  const newAdmin = await Admin.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    role: "admin",
    isActive: true,
    // clerkUserId intentionally omitted — bound on first login
  });

  // Step 2 — send a Clerk invitation so the new admin can sign up/log in
  let invitationWarning = null;
  try {
    const frontendAdminUrl =
      process.env.FRONTEND_ADMIN_URL ||
      process.env.NEXT_PUBLIC_FRONTEND_ADMIN_URL ||
      "http://localhost:3001";

    await clerkClient.invitations.createInvitation({
      emailAddress: newAdmin.email,
      redirectUrl: `${frontendAdminUrl}/auth/login`,
      publicMetadata: { role: "admin" },
      ignoreExisting: true,
    });
  } catch (clerkError) {
    // Mongo record is already created — surface the warning but don't roll back.
    // The admin can still log in if they already have a Clerk account with this email.
    invitationWarning =
      `Admin account created in database, but Clerk invitation failed: ` +
      getErrMsg(clerkError, "Unknown Clerk error") +
      `. The new admin can still log in if they already have a Clerk account ` +
      `using this email address — the account will auto-bind on first sign-in.`;
    console.warn("[superAdminController] Clerk invitation failed:", clerkError?.message);
  }

  res.status(201).json({
    success: true,
    message: "Admin account created successfully",
    admin: sanitizeAdmin(newAdmin),
    ...(invitationWarning && { invitationWarning }),
  });
});

/**
 * PUT /api/superadmin/admins/:id
 * Update an admin's name, email, and/or role.
 * A superadmin can promote another admin to superadmin, or demote a superadmin
 * to admin — but cannot demote themselves if they are the last superadmin.
 */
const updateAdmin = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, email, role } = req.body;

  const admin = await Admin.findById(id);
  if (!admin) {
    res.status(404);
    throw new Error("Admin not found");
  }

  // Guard: cannot demote yourself if you're the last superadmin
  if (
    role === "admin" &&
    admin.role === "superadmin" &&
    String(admin._id) === String(req.admin._id)
  ) {
    res.status(400);
    throw new Error("You cannot demote yourself");
  }

  // Guard: cannot leave zero superadmins
  if (role === "admin" && admin.role === "superadmin") {
    const superAdminCount = await Admin.countDocuments({ role: "superadmin", isActive: true });
    if (superAdminCount <= 1) {
      res.status(400);
      throw new Error("Cannot demote: at least one active superadmin must remain");
    }
  }

  if (name !== undefined) admin.name = name.trim();
  if (email !== undefined) admin.email = email.toLowerCase().trim();
  if (role !== undefined) {
    if (!["admin", "superadmin"].includes(role)) {
      res.status(400);
      throw new Error("role must be 'admin' or 'superadmin'");
    }
    admin.role = role;
  }

  await admin.save();

  res.json({
    success: true,
    message: "Admin updated successfully",
    admin: sanitizeAdmin(admin),
  });
});

/**
 * PATCH /api/superadmin/admins/:id/deactivate
 * Soft-deactivate an admin account (sets isActive: false).
 * A superadmin cannot deactivate themselves, and cannot deactivate the
 * last remaining active superadmin.
 */
const deactivateAdmin = expressAsyncHandler(async (req, res) => {
  const { id } = req.params;

  const admin = await Admin.findById(id);
  if (!admin) {
    res.status(404);
    throw new Error("Admin not found");
  }

  // Guard: cannot deactivate yourself
  if (String(admin._id) === String(req.admin._id)) {
    res.status(400);
    throw new Error("You cannot deactivate your own account");
  }

  // Guard: cannot leave zero active superadmins
  if (admin.role === "superadmin") {
    const activeSuperAdminCount = await Admin.countDocuments({
      role: "superadmin",
      isActive: true,
    });
    if (activeSuperAdminCount <= 1) {
      res.status(400);
      throw new Error("Cannot deactivate: at least one active superadmin must remain");
    }
  }

  admin.isActive = false;
  await admin.save();

  res.json({ success: true, message: "Admin account deactivated", adminId: id });
});

// ─── Platform Bank Info ───────────────────────────────────────────────────────

/**
 * GET /api/superadmin/bank-info
 * Fetch the platform's current settlement bank details.
 * Returns null data (not 404) if not yet configured — the frontend shows an
 * "not configured" state in that case.
 */
const getPlatformBankInfo = expressAsyncHandler(async (req, res) => {
  const info = await PlatformBankInfo.findOne({ singleton: "platform" }).populate(
    "updatedBy",
    "name email"
  );
  res.json({ success: true, bankInfo: info || null });
});

/**
 * PUT /api/superadmin/bank-info
 * Create or update the platform's settlement bank details (upsert).
 */
const upsertPlatformBankInfo = expressAsyncHandler(async (req, res) => {
  const { bankName, accountNumber, accountHolderName, bankCode } = req.body;

  if (!bankName || !accountNumber || !accountHolderName) {
    res.status(400);
    throw new Error("bankName, accountNumber, and accountHolderName are required");
  }

  const info = await PlatformBankInfo.findOneAndUpdate(
    { singleton: "platform" },
    {
      $set: {
        bankName: bankName.trim(),
        accountNumber: accountNumber.trim(),
        accountHolderName: accountHolderName.trim(),
        bankCode: (bankCode || "").trim(),
        updatedBy: req.admin._id,
      },
    },
    { new: true, upsert: true, runValidators: true }
  ).populate("updatedBy", "name email");

  res.json({
    success: true,
    message: "Platform bank info updated successfully",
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
