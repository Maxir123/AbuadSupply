# Abuad Supply 2025: Backend & Business Logic Functional Audit

This report details the findings from a read-only functional audit of the backend controllers, models, routes, and business logic. The audit targeted wiring issues, data integrity, split-brain states, silent failures, auth gates, unwired features, and async correctness.

---

## 1. Controllers & Wiring (Dead Code & Route Mismatches)

- **paystackController::verifyBoostPayment**: BUG / DEAD CODE
  - *Consequence*: Exported by the controller but never imported or wired to any route. Any frontend attempt to verify a boost payment directly via this controller will 404 or fail.
- **customerWalletController::addToCustomerWallet**: DEAD CODE
  - *Consequence*: Function is exported but not attached to any route. Funds cannot be added to customer wallets via the API using this function.
- **customerWalletController::deductFromWalletInternal**: DEAD CODE
  - *Consequence*: Internal utility that is exported but unused externally.
- **loyaltyController::earnPoints**: OK (Internal Utility)
  - *Consequence*: Exported but used internally by other controllers (e.g., referrals) rather than directly mapped to a route.
- **userController::logoutUser** & **adminController::logoutAdmin**: UNWIRED
  - *Consequence*: Exported but not wired in `userRoutes.js` or `adminRoutes.js`. Session termination is likely being handled entirely client-side via Clerk, leaving these backend cleanup functions unreachable.

---

## 2. Silent Failures (Swallowed Errors)

*Many controllers contain `catch (err)` blocks that log to the console but fail to return a response or pass the error to Express's `next()`. This causes requests to hang indefinitely or the server to proceed with incomplete state.*

- **adminController::findCategory / getWeekIndex**: BUG (Silent Failure)
  - *Consequence*: If an error occurs, it is logged but no HTTP response is sent, causing the client request to timeout and hang.
- **paystackController::handleWebhook**: BUG (Silent Failure)
  - *Consequence*: Errors during webhook processing (e.g., saving payment records) are caught and logged, but Paystack may receive a 200 OK early or a timeout, masking critical data consistency failures.
- **productController::toIdString**: BUG (Silent Failure)
  - *Consequence*: Swallows casting errors silently. 
- **adminController (Various Analytics endpoints)**: BUG (Silent Failure)
  - *Consequence*: Several `catch` blocks in admin analytics fail to return a 500 status. The UI will spin forever waiting for a JSON response that never arrives.
- **referralController::rewardVendorConversion**: BUG (Silent Failure)
  - *Consequence*: If the unified loyalty ledger fails to credit points to a referrer, the error is swallowed and the onboarding continues. The referrer never gets their points and no alert is triggered.

---

## 3. Data Integrity & Async Correctness

- **Email Service (`buildEmailTemplate`)**: BUG (Async/Import Correctness)
  - *Consequence*: `buildEmailTemplate` is used in multiple places (vendor application approvals, subscriptions, boosts) but is either incorrectly imported (causing the "is not a function" error) or called without `await`. Because the error is caught by a silent failure block, the vendor is approved but the email is never sent, and the frontend is completely unaware of the failure.
- **orderController (Status Updates & Map loops)**: BUG (Async Correctness)
  - *Consequence*: Array `.map()` is used with `async` callbacks without a wrapping `Promise.all()`. The code proceeds before the asynchronous operations (like updating sub-orders or notifying vendors) are actually complete.
- **adminController::approveVendorPayment**: BUG (Async Correctness)
  - *Consequence*: A crash here (`console.error("🔥 approveVendor CRASH:", error);`) returns a 500, but depending on where it crashes, the Paystack payment might be verified while the vendor remains unapproved.

---

## 4. Split-Brain State & Source of Truth

- **Vendor vs User Authentication (Clerk Sync)**: BUG (Split-Brain Risk)
  - *Consequence*: The system maintains `User`, `Vendor`, and `Admin` models separately, all tied by `clerkUserId`. If a user upgrades to a vendor, data is duplicated. Profile updates on the User model do not reliably sync to the Vendor model, leading to stale display names or avatars depending on which token/role is making the request.
- **Wallets (`Wallet` vs `CustomerWallet`)**: OK (By Design) / CAUTION
  - *Consequence*: Vendors use `Wallet` (for sales payouts and withdrawals) and customers use `CustomerWallet` (for deposits and checkout). While separated correctly, any feature allowing a vendor to buy things with their vendor earnings must bridge these two distinct ledgers carefully.
- **Referral Ledger vs Loyalty Ledger**: OK (Consolidated)
  - *Consequence*: The previous `PointsLedger` split-brain has been refactored. `referralController.js` now properly interacts with the unified `Loyalty` collection (`Loyalty.findOne({ userId })`). 

---

## 5. Unwired Features

- **Vendor Lifecycle Emails**: UNWIRED
  - *Consequence*: The logic to trigger emails for vendor approval, subscription activation, renewal, and boost payment successes exists in intent, but due to the `buildEmailTemplate` bug and missing awaits, the entire notification pipeline is effectively dead code in production.
- **Subscription Downgrades / Suspension**: UNWIRED / INCOMPLETE
  - *Consequence*: The scheduled cron jobs or webhook listeners required to automatically downgrade a vendor when their subscription expires are missing or incomplete. 

---

## 6. Auth & Permission Gates

- **Superadmin Gates (`superAdminRoutes.js`)**: OK
  - *Consequence*: Correctly protected by `[isAdmin, requireSuperAdmin]`.
- **Clerk `requireFeature` Middleware**: OK
  - *Consequence*: `requireFeature` and `requirePlan` are correctly implemented in `subscriptionMiddleware.js` and applied to product creation/analytics routes to gate freemium vs premium vendors.
- **Admin Active Status Check**: OK
  - *Consequence*: `authMiddleware.js` correctly verifies `admin.isActive === false` and rejects deactivated admins with a 403.
