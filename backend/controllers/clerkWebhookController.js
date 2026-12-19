const { Webhook } = require('svix');
const User = require('../models/userModel');
const Vendor = require('../models/vendorModel');
const Admin = require('../models/adminModel');
const WebhookEvent = require('../models/webhookEventModel');

function extractVerifiedEmail(evtData) {
  const emailAddresses = evtData?.email_addresses;
  if (!Array.isArray(emailAddresses) || emailAddresses.length === 0) {
    return { email: null, isVerified: false };
  }
  const primary =
    emailAddresses.find((e) => e.id === evtData.primary_email_address_id) ||
    emailAddresses[0];
  const email = primary?.email_address
    ? String(primary.email_address).toLowerCase().trim()
    : null;
  const isVerified = primary?.verification?.status === 'verified';
  return { email, isVerified };
}

const clerkWebhookHandler = async (req, res) => {
  if (!process.env.CLERK_WEBHOOK_SECRET) {
    console.error('CLERK_WEBHOOK_SECRET is not configured');
    return res.status(500).json({ success: false, message: 'Webhook configuration error' });
  }

  let evt;
  try {
    const payloadString = Buffer.isBuffer(req.body)
      ? req.body.toString('utf8')
      : typeof req.body === 'string'
        ? req.body
        : JSON.stringify(req.body);

    const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET);
    evt = wh.verify(payloadString, req.headers);
  } catch (err) {
    console.error('Clerk Webhook signature error:', err.message);
    return res.status(400).json({ success: false, message: err.message });
  }

  const svixId = req.headers['svix-id'];
  if (!svixId) {
    return res.status(400).json({ success: false, message: 'Missing svix-id header' });
  }

  // Replay protection: insert atomic idempotency lock before mutating state
  let lockDoc;
  try {
    lockDoc = await WebhookEvent.create({
      provider: 'clerk',
      eventId: String(svixId),
      eventType: evt.type,
      reference: evt.data?.id || null,
      status: 'processing',
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(200).json({ success: true, message: 'Duplicate webhook ignored', deduplicated: true });
    }
    console.error('Clerk Webhook idempotency lock error:', err.message);
    return res.status(500).json({ success: false, message: 'Internal error' });
  }

  try {
    const { id, first_name, last_name, image_url } = evt.data || {};
    const { email, isVerified } = extractVerifiedEmail(evt.data);
    const name = `${first_name || ''} ${last_name || ''}`.trim() || (email ? email.split('@')[0] : 'User');

    if (evt.type === 'user.created') {
      if (!email) {
        await WebhookEvent.findByIdAndUpdate(lockDoc._id, { status: 'failed' });
        return res.status(400).json({ success: false, message: 'No email provided' });
      }

      let linked = false;

      // Only link to unbound accounts when Clerk email is verified (blocks hijack)
      if (isVerified) {
        const unboundFilter = {
          email,
          $or: [{ clerkUserId: { $exists: false } }, { clerkUserId: null }, { clerkUserId: '' }],
        };

        const [userRes, vendorRes, adminRes] = await Promise.all([
          User.updateOne(unboundFilter, { $set: { clerkUserId: id } }),
          Vendor.updateOne(unboundFilter, { $set: { clerkUserId: id } }),
          Admin.updateOne(unboundFilter, { $set: { clerkUserId: id } }),
        ]);

        if (userRes.modifiedCount > 0 || vendorRes.modifiedCount > 0 || adminRes.modifiedCount > 0) {
          linked = true;
        }
      }

      // Check if user already exists with this clerkUserId or verified email
      const alreadyExists = await User.findOne({
        $or: [{ clerkUserId: id }, { email }],
      });

      if (!linked && !alreadyExists) {
        await User.create({
          clerkUserId: id,
          name,
          email,
          avatar: {
            public_id: `clerk_${id}`,
            url: image_url || 'https://res.cloudinary.com/demo/image/upload/v1/avatars/default.png',
          },
        });
      }

      await WebhookEvent.findByIdAndUpdate(lockDoc._id, {
        status: 'processed',
        processedAt: new Date(),
      });
      return res.status(200).json({ success: true, message: 'Webhook processed - user.created' });
    }

    if (evt.type === 'user.updated') {
      if (!email) {
        await WebhookEvent.findByIdAndUpdate(lockDoc._id, { status: 'failed' });
        return res.status(400).json({ success: false, message: 'No email provided' });
      }

      const updateData = { name };
      if (isVerified) updateData.email = email;
      if (image_url) updateData['avatar.url'] = image_url;

      await Promise.all([
        User.updateMany({ clerkUserId: id }, { $set: updateData }),
        Vendor.updateMany({ clerkUserId: id }, { $set: updateData }),
        Admin.updateMany({ clerkUserId: id }, { $set: updateData }),
      ]);

      await WebhookEvent.findByIdAndUpdate(lockDoc._id, {
        status: 'processed',
        processedAt: new Date(),
      });
      return res.status(200).json({ success: true, message: 'Webhook processed - user.updated' });
    }

    if (evt.type === 'user.deleted') {
      await Promise.all([
        User.updateMany({ clerkUserId: id }, { $unset: { clerkUserId: 1 }, $set: { isDeleted: true } }),
        Vendor.updateMany({ clerkUserId: id }, { $unset: { clerkUserId: 1 } }),
        Admin.updateMany({ clerkUserId: id }, { $unset: { clerkUserId: 1 } }),
      ]);

      await WebhookEvent.findByIdAndUpdate(lockDoc._id, {
        status: 'processed',
        processedAt: new Date(),
      });
      return res.status(200).json({ success: true, message: 'Webhook processed - user.deleted' });
    }

    await WebhookEvent.findByIdAndUpdate(lockDoc._id, {
      status: 'processed',
      processedAt: new Date(),
    });
    return res.status(200).json({ success: true, message: 'Webhook received but unhandled type' });
  } catch (err) {
    await WebhookEvent.deleteOne({ _id: lockDoc._id }).catch(() => {});
    console.error('Clerk Webhook processing error:', err.message);
    return res.status(500).json({ success: false, message: 'Webhook processing failed' });
  }
};

module.exports = { clerkWebhookHandler, extractVerifiedEmail };
