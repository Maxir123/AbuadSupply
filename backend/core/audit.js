const AuditLog = require('../models/auditLogModel');

/**
 * Normalize actor details into the exact schema required by AuditLog.performedBy:
 * { type: 'user'|'vendor'|'admin'|'system', id, email, name }
 */
function normalizeActor(performedBy) {
  if (!performedBy) return { type: 'system', name: 'system' };
  if (performedBy.type && ['user', 'vendor', 'admin', 'system'].includes(performedBy.type)) {
    return {
      type: performedBy.type,
      id: performedBy.id || undefined,
      email: performedBy.email || undefined,
      name: performedBy.name || undefined,
    };
  }
  // Support passing a Mongoose Admin/Vendor/User document directly
  if (performedBy._id) {
    const rawRole = String(performedBy.role || '').toLowerCase();
    let type = 'user';
    if (rawRole === 'admin' || rawRole === 'superadmin') type = 'admin';
    else if (rawRole === 'vendor') type = 'vendor';
    return {
      type,
      id: performedBy._id,
      email: performedBy.email || undefined,
      name: performedBy.name || performedBy.fullName || undefined,
    };
  }
  return { type: 'system', name: 'system' };
}

/**
 * Record an immutable audit trail entry for admin, financial, moderation, or role mutations.
 * Supports passing a Mongoose session when called inside a transaction.
 */
async function logAudit(
  {
    action,
    entity,
    entityId,
    performedBy,
    req = null,
    description = '',
    changes = undefined,
    status = 'success',
    metadata = undefined,
  },
  session = null
) {
  const doc = {
    action,
    entity,
    entityId: entityId || undefined,
    performedBy: normalizeActor(performedBy),
    description,
    changes,
    ip: req ? req.ip || req.headers?.['x-forwarded-for'] || undefined : undefined,
    userAgent: req ? req.headers?.['user-agent'] || undefined : undefined,
    status,
    metadata,
  };

  if (session) {
    const [created] = await AuditLog.create([doc], { session });
    return created;
  }
  return AuditLog.create(doc);
}

/**
 * Fire-and-forget safe wrapper for non-transactional handlers where audit failure
 * should be logged but not mask primary business outcomes unless strict mode is wanted.
 */
async function logAuditSafe(payload, session = null) {
  try {
    return await logAudit(payload, session);
  } catch (err) {
    console.error('[AuditLog] Failed to persist audit entry:', err.message);
    return null;
  }
}

module.exports = {
  normalizeActor,
  logAudit,
  logAuditSafe,
};
