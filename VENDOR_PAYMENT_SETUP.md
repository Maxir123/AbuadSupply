# Vendor Payment System Setup Guide

## Environment Variables Required

Add these to your `.env` file in the backend folder:

```env
# Paystack Configuration
PAYSTACK_SECRET_KEY=sk_live_xxxxx or sk_test_xxxxx
PAYSTACK_PUBLIC_KEY=pk_live_xxxxx or pk_test_xxxxx

# Backend URL (for payment callbacks)
BACKEND_URL=http://localhost:5000

# Frontend URL (for redirects after payment)
FRONTEND_URL=http://localhost:3000
```

## Payment Flow

### 1. **Vendor Registration & Payment Initiation**
- Vendor registers and gets a `vendorId`
- Frontend calls: `POST /api/vendor/:vendorId/pay-registration`
- Backend returns Paystack authorization URL
- Vendor gets redirected to Paystack payment page

### 2. **Payment Processing**
- Vendor completes payment on Paystack
- Paystack redirects to: `GET /api/paystack/callback?reference=ref_xxx&vendorId=xxx`
- Backend verifies payment with Paystack API
- Backend creates `VendorPayment` record
- Backend updates vendor's `registrationFeePaid = true`
- Backend creates admin notification
- Backend redirects vendor to: `FRONTEND_URL/vendor-dashboard?payment=success`

### 3. **Admin Dashboard**
- Admin can view all vendors with payment status: `GET /api/admin/vendors`
- Response includes:
  ```json
  {
    "vendorName": "John Doe",
    "hasPaid": true,
    "paymentStatus": "completed",
    "approvalStatus": "pending",
    "paymentAmount": 25000,
    "paymentDate": "2024-05-25T10:30:00Z"
  }
  ```

- Admin can see vendors pending approval: `GET /api/admin/vendors/pending-approval`
- Admin can approve payment: `POST /api/admin/vendor-payments/:paymentId/approve`
- Admin can reject payment: `POST /api/admin/vendor-payments/:paymentId/reject`

## API Endpoints

### Vendor Endpoints
- `POST /api/vendor/:vendorId/pay-registration` - Initiate registration payment
- `POST /api/vendor/:vendorId/subscribe` - Initiate subscription payment
- `GET /api/vendor/verify-registration-payment?reference=xxx` - Verify payment (API)
- `GET /api/vendor/verify-subscription?reference=xxx` - Verify subscription (API)

### Paystack Endpoints
- `POST /api/paystack/initialize` - Initialize order payment
- `GET /api/paystack/callback?reference=xxx&vendorId=xxx` - Payment callback (redirect from Paystack)
- `GET /api/paystack/verify-vendor-payment?reference=xxx` - API verification
- `POST /api/paystack/webhook` - Paystack webhook for order payments

### Admin Endpoints
- `GET /api/admin/vendors` - All vendors with payment status
- `GET /api/admin/vendors/:id` - Single vendor with payment details
- `GET /api/admin/vendors/pending-approval` - Vendors awaiting approval
- `GET /api/admin/vendor-payments` - All vendor payments
- `GET /api/admin/vendor-payments/pending` - Pending vendor payments
- `GET /api/admin/vendor-payments/:id` - Single payment details
- `POST /api/admin/vendor-payments/:id/approve` - Approve payment
- `POST /api/admin/vendor-payments/:id/reject` - Reject payment
- `GET /api/admin/vendor-payments/stats` - Payment statistics

## Payment Status Indicators

| Status | Meaning |
|--------|---------|
| `not_paid` | Vendor hasn't paid yet |
| `completed + pending` | **PAID - Awaiting Admin Approval** ✨ |
| `completed + approved` | Approved & Vendor account active ✅ |
| `completed + rejected` | Payment rejected by admin ❌ |

## Frontend Integration

After payment completes, redirect user to:
```
/vendor-dashboard?payment=success&reference=ref_xxx
```

Display success message:
```
✅ Payment verified successfully! Your account is under review.
We'll notify you once the admin approves your account.
```

## Debugging

Check backend logs for payment processing:
```
✅ Payment Data: {...}
✅ VendorPayment created: [id]
✅ Vendor marked as paid: [id]
✅ Admin notification created
```

If payment doesn't show in admin panel:
1. Check MongoDB for VendorPayment record
2. Verify vendor.registrationFeePaid = true
3. Check if BACKEND_URL env variable is set correctly
4. Check Paystack webhook logs for 'charge.success' event
5. Verify response includes `paystackResponse` data

## Models

### VendorPayment
- `vendor` - Reference to Vendor
- `type` - 'registration_fee' or 'subscription'
- `amount` - Payment amount in Naira
- `paymentStatus` - 'pending' | 'completed' | 'failed'
- `approvalStatus` - 'pending' | 'approved' | 'rejected'
- `paystackReference` - Unique Paystack transaction ID
- `approvedBy` - Admin ID who approved
- `rejectionReason` - If rejected
- `paystackResponse` - Full Paystack response data

## Testing

1. **Local Testing**
   - Use Paystack test keys
   - Use test card: 4084 0343 8020 0259 (expires any future date, CVV any 3 digits)

2. **Check Payment Recording**
   ```bash
   db.vendorpayments.findOne({ paystackReference: 'ref_xxx' })
   ```

3. **Check Vendor Status**
   ```bash
   db.vendors.findOne({ _id: ObjectId('xxx') })
   # Should show: registrationFeePaid: true, paystackReference: 'ref_xxx'
   ```
