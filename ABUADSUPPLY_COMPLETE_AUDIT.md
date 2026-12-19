# ABUADSUPPLY — COMPLETE TECHNICAL, SECURITY & BUSINESS AUDIT

**Audit Date:** 2026-12-19  
**Audit Type:** Strictly Read-Only Evidence-Based Technical, Security, Database, Infrastructure & Product Readiness Audit  
**Repository Inspected:** `c:\projects\AbuadSupply` (Git remote: `origin https://github.com/Maxir123/AbuadSupply`, branch: `main`)

---

## Audit Methodology, Scope & Limitations

- **Verified Facts vs. Assumptions & Recommendations:** Every factual claim in this report is derived directly from inspecting source code, `package.json` manifests, configuration files, and Git metadata in the local repository. Architectural projections (such as capacity scenarios in Section 13 and reusability estimates in Section 16J) are explicitly marked as **estimates/assumptions**, not measured benchmarks.
- **Zero Modifications Made:** No application files, database records, dependencies, or configurations were modified during this audit. Only this audit report (`ABUADSUPPLY_COMPLETE_AUDIT.md`) was created.
- **Zero Secrets Exposed:** No secret keys, tokens, passwords, or connection credentials are printed anywhere in this report. Only environment variable *names* and file paths are referenced.
- **Items That Could Not Be Inspected (Explicitly Noted):**
  - Live production deployments on **Vercel** and **Railway** (no deployment configs or CLI access to live dashboards/logs).
  - Live **MongoDB Atlas** cluster (actual collection sizes, real-world index builds, Atlas Search configs, backup schedules, and IP whitelists).
  - Live **Paystack**, **Clerk**, **Cloudinary**, **Upstash Redis**, **Arcjet**, and **Resend** dashboards/settings (e.g., webhook URLs, active keys, rate-limit quotas, billing tiers).
  - Real production traffic, APM telemetry, or load-test metrics.
  - Legal/licensing agreements between the repository owner and original template authors.

### Severity Scale Used Throughout This Report
- **CRITICAL:** Immediately exploitable financial loss, data breach, account takeover, unauthenticated data mutation, or complete system failure.
- **HIGH:** Serious security weakness, broken core feature, severe scalability/data-integrity bug, or major architectural blocker.
- **MEDIUM:** Functional defect, maintainability/duplication hazard, accessibility/UX issue, or partial security gap.
- **LOW:** Minor hygiene issue, dead code, cosmetic bug, or non-urgent optimization.
- **INFORMATIONAL:** Verified architectural fact, inventory record, or strategic observation.

---

## 1–3. Complete Codebase Inventory & Directory Map

### 3.1 Repository Structure & Classification

| Path | Purpose | Status | Evidence / Notes |
|---|---|---|---|
| `backend/` | Express 4 + Mongoose 8 + Socket.io 4 REST & real-time API (`server.js`, 39 controllers, 39 route modules, 48 models, 7 services, 3 cron modules + 1 util cron, 4 middleware, 18 utils, 5 react-email templates) | **Functional (with critical security & hygiene debt)** | Actively handles commerce, vendor, admin, and payment APIs, but contains 6 unauthenticated debug/mutation routes in `server.js`, broken middleware ordering, and ~75 root-level ad-hoc scripts. |
| `frontend/` | Customer storefront & vendor portal (Next.js 14 Pages Router, 65 page files, Redux Toolkit with 14 slices) | **Functional (with legacy auth & UI bloat)** | Core shopping and vendor UIs work, but mixes Clerk + NextAuth, mixes Tailwind/Radix + MUI, has 4 stored XSS sinks, and wastes SSR on homepage. |
| `frontend-admin/` | Admin & Superadmin dashboard (Next.js 15 Pages Router, 30 page files, Redux Toolkit with 8 slices) | **Partially Functional** | Core admin CRUD works, but has zero server-side auth, 6 pages missing `withAdminAuth`, broken real-time inbox (`SocketProvider` unmounted), broken settings FormData serialization, and duplicate `/jobs` vs `/admin/jobs` pages. |
| `backend/models/` | 48 Mongoose schemas | **Partially Functional / Duplicated** | 41 active models (several overlapping: `Product`/`Sale`, `Notification`/`VendorNotification`, `User`/`Vendor`/`Admin`), plus **7 completely unused dead models** (`AdModel`, `bidModel`, `categoryModel`, `collectionModel`, `inventoryModel`, `productVariantModel`, `warehouseModel`). |
| `backend/routes/` | 39 Express route files | **Partially Functional / Duplicated** | 35 mounted in `server.js`; **4 completely unmounted dead route files** (`categoryRoutes.js`, `adminSubscriptionRoutes.js`, `vendorBankRoutes.js`, `uploadRoutes.js`). |
| `backend/scripts/` | 16 one-off seed/migration/wipe scripts + `scripts/tools/audit_wallet.js` | **Partially Functional** | Only `seedCategories.js` is wired in `backend/package.json`. Several destructive wipe scripts (`wipe_data.js`, `wipe_external_services.js`) sit in the repo. |
| `backend/emails/` | 5 React Email JSX templates | **Functional** | Compiled synchronously at runtime via `@babel/core` in `backend/utils/renderEmail.js`. |
| `backend/uploads/` | Legacy local upload folder | **Unused** | Empty; `server.js:43` notes Cloudinary migration removed local uploads, yet `productController.js:24-27` still runs `fs.mkdirSync` for it. |
| `backend/scratch/` | 3 developer scratch scripts (`checkBoosts.js`, `mockBoost.js`, `testClawback.js`) | **Unused / Abandoned** | Tracked in Git; zero production references. |
| `scratch/` | 5 AI/dev scratch dumps (`audit.py`, `audit_script_out.md`, `backend_code.md` [735 KB], `routes_middleware.md` [63 KB], `vendor_orders_investigation.js`) | **Unused / Abandoned** | Tracked in Git; bloats repo and duplicates entire backend source in Markdown. |
| `docs/` | 8 static PNG screenshots in `docs/screenshots/` | **Informational** | Visual snapshots only; no architecture/API docs. |
| `.agents/` | Local AI agent skill metadata (`.agents/skills/arcjet`) | **Dev Tooling** | Not part of runtime app. |
| `frontend/components/` | Empty folder (`components/common/`) | **Unused** | Real components live in `frontend/src/components/`. |
| `frontend/contexts/` | Contains `SocketContext.js` | **Functional (Misplaced)** | Lives outside `frontend/src/`; imported by `frontend/src/components/vendor/VendorInboxMessages.js:24`, never mounted in `_app.js`. |
| `frontend/src/pages/api/auth/` | `[...nextauth].js` + `support/contact.js` | **Partially Functional / Duplicated** | Legacy NextAuth Google OAuth coexists with Clerk; `support/contact.js` duplicates backend `/api/support/contact`. |
| Root `Abuadsupply.md` | 65 KB AI build specification | **Duplicated / Mismatched** | Describes a *different* stack (Next.js App Router, TypeScript, Zod, custom JWT, no chat) than what is actually built (Pages Router JS, Express CJS, Clerk, Socket.io). |

### 3.2 Abandoned Experiments, Backup Files & Script Sprawl
- **[HIGH] Backup & Dump Files Tracked in Git:** `backend/controllers/orderController_backup.js` (45.5 KB), `frontend/src/components/user/OrderDetails.js.bak` (19.3 KB), `backend/specs_migration_backup_1786027417066.json`, `frontend/public/images/store-backup.png`, root `out.json` (39.4 KB), `backend/orders_out.json`, `scratch/backend_code.md` (735 KB), `scratch/routes_middleware.md` (63 KB), `backend/test.jpg`.
- **[MEDIUM] ~100+ Ad-Hoc Scripts in Root, `backend/`, and `frontend/`:** Over 26 Python/JS one-off patch scripts at repo root (`fix_allsale.py`, `fix_routing.py`, `updateAdminSlice.js`, etc.), ~75 root scripts in `backend/` (`check*.js`, `fix*.js`, `reset_*.js`, `test*.js`, `createAdmin.js`, `createVendor.js`), and 5 scripts in `frontend/` (`crop.js`, `fix_vendor_layout.py`, `test_checkout.js`, etc.). Several tracked scripts contain hardcoded credentials (see Section 9).
- **[HIGH] Duplicated Implementations:**
  - `frontend-admin/pages/jobs.js` vs `frontend-admin/pages/admin/jobs.js` (incompatible field schemas and status enums).
  - Dual PostCSS configs (`postcss.config.js` AND `postcss.config.mjs`) in both `frontend/` and `frontend-admin/` (in `frontend-admin/`, `.js` loads Tailwind v3 while `.mjs` loads `@tailwindcss/postcss` v4).
  - **41 of 87** source files in `frontend-admin/` (`components/ui/*`, `axiosInstance.js`, `statusUtils.js`, `categoryAttributes.js`, `brandSlice.js`, `categorySlice.js`, `siteSettingsSlice.js`, etc.) are copy-pasted duplicates of `frontend/` with diverging edits.
  - `formatNaira` is redefined in **26 separate files** in `frontend/` despite `frontend/src/utils/format.js` existing.

---

## 4. Technology Stack Audit

### 4.1 Actual Technology & Version Matrix (Verified from `package.json`)

| Category | Root | `backend` | `frontend` | `frontend-admin` |
|---|---|---|---|---|
| **Node Engine** | Unspecified | Unspecified | `"24.x"` | Unspecified |
| **Language** | JS (CJS) | JS (CJS) + JSX via `@babel/core ^8.0.1` | JS (Pages Router, `jsconfig.json`) | JS (Pages Router, `jsconfig.json`) |
| **TypeScript** | None | None | None | None |
| **Next.js** | — | — | `^14.2.35` | `^15.5.20` |
| **React** | — | `^19.2.8` (for `react-email`) | `^18.3.1` | `^19.0.0` |
| **Express** | — | `^4.19.2` | — | — |
| **MongoDB / Mongoose** | — | `mongoose ^8.10.0`, `mongodb ^7.1.0` | — | — |
| **Auth** | — | `@clerk/clerk-sdk-node ^4.13.23` (deprecated), `jsonwebtoken` | `@clerk/nextjs ^7.5.17` + `next-auth` (legacy) | `@clerk/nextjs ^7.5.17`, `@clerk/themes ^2.4.57` |
| **Payments** | `paypal-rest-sdk ^1.8.1` (unused) | Paystack via `axios ^1.14.0`; `stripe ^15.7.0` (legacy); `paypal-rest-sdk ^1.8.1` (unused) | `react-paystack ^6.0.0` | — |
| **Media** | — | `cloudinary ^2.2.0`, `cloudinary-core ^2.14.1` (unused), `multer ^1.4.5-lts.1`, `sharp ^0.33.5` (unused) | `multer ^2.1.1` (unused) | — |
| **Caching / Security** | — | `@upstash/redis ^1.38.0`, `@upstash/ratelimit ^2.0.8`, `@arcjet/node ^1.9.1`, `express-rate-limit ^8.5.2`, `helmet ^8.2.0`, `node-cache` (unused) | `dompurify ^3.2.4` (unused) | `dompurify` (unused) |
| **Real-time** | — | `socket.io ^4.8.3` | `socket.io ^4.8.3` (server pkg!), `socket.io-client ^4.8.3` | `socket.io-client ^4.8.3` |
| **State** | — | — | `@reduxjs/toolkit ^2.2.5`, `next-redux-wrapper ^8.1.0` | `@reduxjs/toolkit ^2.8.2`, `next-redux-wrapper ^8.1.0` |
| **Styling / UI** | — | — | Tailwind `^3.4.3`, 16 `@radix-ui/*`, `@mui/material`, `@mui/joy`, `@mui/x-data-grid`, `@emotion/*` | Tailwind `^3.4.19`, `@tailwindcss/postcss ^4.3.2`, Radix UI, `@tanstack/react-table` |
| **Email / AI** | — | `resend ^6.18.1`, `@react-email/*`, `@anthropic-ai/sdk ^0.115.0`, `@google-cloud/vision ^5.3.7` (unused) | `nodemailer ^6.10.1`, `googleapis` | — |
| **Testing** | **None** | **None** | **None** | **None** |

### 4.2 Dependency Risks & Recommendations

- **[HIGH] Deprecated Packages:**
  - `@clerk/clerk-sdk-node ^4.13.23` (`backend/package.json:20`): Officially deprecated by Clerk; replace with `@clerk/express` / `@clerk/backend`.
  - `multer ^1.4.5-lts.1` (`backend/package.json`): 1.x line has known security advisories/deprecation; upgrade to `multer ^2.x`.
  - `paypal-rest-sdk ^1.8.1` (root & `backend`): Deprecated by PayPal; 0 references; remove.
  - `moment ^2.30.1` (`frontend` & `frontend-admin`): Maintenance-mode legacy library; standardize on `date-fns`.
  - `react-lottie ^1.2.10` (`frontend` & `frontend-admin`): Unmaintained, incompatible with React 18/19.
- **[HIGH] Version & Ecosystem Conflicts:**
  - `frontend-admin` mixes `tailwindcss ^3.4.19` with `@tailwindcss/postcss ^4.3.2` and sets `eslint: { ignoreDuringBuilds: true }` (`frontend-admin/next.config.mjs:8-10`).
  - `frontend` runs Next 14 / React 18 while `frontend-admin` runs Next 15 / React 19; `next-redux-wrapper ^8.1.0` has known React 19 peer conflicts.
  - Zero TypeScript across the entire codebase, making schema changes across 48 models and 95 frontend pages error-prone.
- **[HIGH] Zero Testing Infrastructure:** No Jest, Vitest, Supertest, Playwright, or Cypress in any package.
- **[MEDIUM] Redundant / Unnecessary Packages:**
  - `backend`: Both `bcrypt` and `bcryptjs`; 3 overlapping rate limiters (`@upstash/ratelimit`, `@arcjet/node`, `express-rate-limit`); unused `cloudinary-core`, `@google-cloud/vision`, `cheerio`, `http-proxy-middleware`, `node-cache`, `sharp`.
  - `frontend`: Entire MUI suite (`@mui/material`, `@mui/joy`, `@mui/icons-material`, `@mui/x-data-grid`, `@mui/x-date-pickers`, `@emotion/*`) used in only ~10 files while Radix/shadcn powers the rest; server-only/unused `socket.io`, `multer`, `ejs`, `jsonwebtoken`, `dayjs`, `chart.js`, `lottie-react`, `react-slick`, `shadcn-ui` (CLI in runtime deps!), `dompurify`.
  - `frontend-admin`: Node-only `jsdom` in runtime `dependencies`; unused `chart.js`, `framer-motion`, `dompurify`, `cmdk`.

### 4.3 Technology Retain / Replace / Evaluate Matrix
- **Retain:** Next.js (upgrade & unify to App Router + TypeScript), React, Tailwind CSS + Radix/shadcn UI, Node.js, Clerk (upgrade backend SDK to `@clerk/express`), Upstash Redis (expand to caching, rate limiting & Socket.io adapter), Resend, Cloudinary (add video + signed direct uploads, or pair with R2/S3 + Mux/Cloudflare Stream for video), Paystack (for Nigeria/Africa; add Stripe/Adyen for international).
- **Replace:** JavaScript → **TypeScript** (strict mode); Pages Router + `next-redux-wrapper` → **Next.js App Router + TanStack Query**; MUI + duplicate icon packs → **Radix/shadcn + Lucide only**; in-process `node-cron` → **BullMQ / Trigger.dev / Inngest**; MongoDB for financial ledger/social graph → **Evaluate PostgreSQL (with Prisma/Drizzle)** for orders, inventory, sourcing, and social relations (see Section 5.3).
- **Remove:** `next-auth`, `paypal-rest-sdk`, `moment`, `react-lottie`, `multer 1.x`, `bcryptjs` (keep one), unused packages.

---

## 5. Database Audit (`backend/models/` — 48 Models)

### 5.1 Complete Model Inventory

#### A. Identity, Auth & Actors (5 Models)
| Model (`backend/models/`) | Key Fields & Types | Required | Relationships (`ref`) | Indexes / Unique | Timestamps | Sensitive Data | Key Flaws |
|---|---|---|---|---|---|---|---|
| `User` (`userModel.js`) | `clerkUserId`, `name`, `email`, `password`, `phoneNumber`, `addresses[]`, `role` (no enum), `followingVendors[]`, `avatar`, `paymentMethod`, `referralCode`, `referredBy`, `resetPasswordToken` | `name`, `email` | `Vendor` (`followingVendors`), `User` (`referredBy`) | Unique: `clerkUserId` (sparse), `email`, `referralCode` (sparse) | Yes (+ redundant `createdAt`) | `password` (**no `select: false`**), `email`, `phoneNumber`, `addresses`, `paystackAuthorization`, `resetPasswordToken` | **CRITICAL:** Password hash returned by default. Unbounded `followingVendors[]`. No `username`/`handle`/`bio`. |
| `Vendor` (`vendorModel.js`) | `clerkUserId`, `name`, `email`, `password`, `phoneNumber`, `vendorType`, KYC fields (`matricNumber`, `governmentId`, `studentIdCard`, `selfieHoldingId`, `cacCertificate`, `utilityBill`, `guarantor*`), **duplicate bank fields** (`bankName`/`accountNumber` AND `vendorBankInfo`), `followers[]`, `status`, `isVerified`, `isSystemVendor`, `subscription` subdoc, `isBlocked` | `name`, `email`, `phoneNumber` | `User` (`followers`) | Unique: `clerkUserId` (sparse), `email`; Index: `isVerified`, `isSystemVendor` | Yes | `password` (**no `select: false`**), plaintext bank details (x2), KYC IDs, guarantor PII | **CRITICAL:** Password exposed by default; pre-save hook lacks `!this.password` guard. Duplicate bank fields. `matricNumber` has `sparse: true` without `index`/`unique` (no-op). Unbounded `followers[]`. Missing indexes on `status`, `vendorType`, `isBlocked`. |
| `Admin` (`adminModel.js`) | `clerkUserId`, `name`, `email`, `password`, `phoneNumber`, `role` (`admin\|superadmin`), `isActive`, `avatar` | `name`, `email` | None | Unique: `clerkUserId` (sparse), `email` | Yes | `password` (**no `select: false`**), `email`, `phoneNumber`, `resetPasswordToken` | **CRITICAL:** Password hash exposed by default. Only 2 coarse roles (`admin`/`superadmin`). |
| `VendorApplication` (`vendorApplicationModel.js`) | `vendorType` (8-value enum), `clerkUserId`, `user`, `fullName`, `phoneNumber`, `email`, KYC docs, `registrationFee`, bank details, `status`, `reviewedBy`, `statusHistory[]` | `fullName`, `phoneNumber` | `User`, `Admin`, `refPath` | Unique: `email` (sparse); `{ status: 1, createdAt: -1 }` | Yes | Full KYC docs + plaintext bank details | Duplicates KYC/bank PII from `Vendor`; `vendorType` enum mismatches `Vendor`; missing index on `user` & `clerkUserId`. |
| `DeliveryPerson` (`deliveryPersonModel.js`) | `name`, `email`, `phoneNumber`, `vehicleType`, `licensePlate`, `status` (`Active\|Inactive`) | `name`, `email`, `phoneNumber`, `vehicleType` | None | Unique: `email` | Yes | `email`, `phoneNumber`, `licensePlate` | Missing index on `status`; no link to `Order` or auth account. |

#### B. Catalog, Products, Inventory & Promotions (8 Models)
| Model | Key Fields & Relationships | Indexes / Unique | Timestamps | Key Flaws |
|---|---|---|---|---|
| `Product` (`productModel.js`) | `name`, `slug`, `description`, `productType` (11-value enum), `sku`, `brand` (**String, not ref**), `manufacturer` (**String**), `vendorId -> Vendor`, `mainCategory`/`subCategory`/`subSubCategory`, `collections[]`, `price`, `compareAtPrice`, `costPrice`, `stock`, `images[]`, `videos[]`, embedded `variants[]`, `isOfficialProduct`, `isFeatured`, `isSponsored`, `activeBoost`, `badges[]`, `rating`, `numReviews`, `totalSales`, `viewCount`, `wishlistCount`, `searchScore`, `isActive`, `isApproved` | Text index (`name`, `description`, `tags`, `brand`, `sku`), unique `slug`, unique/sparse `sku`, + 12 indexes | Yes | Mega-schema bloat (11 types in 1 collection); dead `reviewSchema` at lines 6-26; dual variant & inventory systems; missing `{ isActive: 1, isApproved: 1, mainCategory: 1 }` and `{ "activeBoost.status": 1, "activeBoost.expiresAt": 1 }`. |
| `Sale` (`saleModel.js`) | Parallel product schema (`name`, `slug`, `description`, categories, `brand`, `originalPrice`, `discountPrice`, `saleStart`/`saleEnd`, `stock`, `vendorId -> Vendor`, `variants[]`, `images[]`, **embedded `reviews[]` with `user: Mixed`**, `activeBoost`) | ONLY `slug` (unique) & text index | Yes | **HIGH:** Parallel catalog forces dual queries + in-memory merge everywhere. Missing indexes on `vendorId`, categories, `saleEnd`, `discountPrice`, `activeBoost.status`. Unbounded embedded `reviews[]`. |
| `ProductVariant` (`productVariantModel.js`) | `product -> Product`, `sku`, `price`, `stock`, `attributes` (Map) | `{ product, sku }`, `barcode`, `attributes.color/size` | Yes | **DEAD (0 refs)**; duplicates `Product.variants[]`. |
| `Inventory` & `InventoryMovement` (`inventoryModel.js`) | `product`, `variant`, `warehouse`, `quantity`, `reservedQuantity`, `availableQuantity`, movement ledger | Unique `{ product: 1, warehouse: 1 }` (**BUG: omits `variant`!**) | Yes | **DEAD (0 refs)**; unique index prevents storing 2 variants in the same warehouse. |
| `Warehouse` (`warehouseModel.js`) | `name`, `vendor -> Vendor`, `location`, `isPrimary`, `status` | `vendor`, `{ vendor, isPrimary }` | Yes | **DEAD (0 refs)**. |
| `Brand` (`brandModel.js`) | `name` (req, unique), `description`, `logo` (typo: `require: false`) | Unique `name` | Yes (+ redundant `createdAt`) | Not referenced by `Product` or `Sale` (both store plain `String`). |
| `Collection` (`collectionModel.js`) | `name`, `slug`, `type`, `rules[]`, `products[]` (unbounded), `vendor -> Vendor` | Redundant `slug` index, `{ isActive, isFeatured, sortOrder }`, `vendor` | Yes | **DEAD (0 refs)**. |
| `ProductBoost` (`productBoostModel.js`) | `vendorId -> Vendor`, `productId -> Product`, `tier`, `pricePaid`, `rankingBonus`, `paidWith`, `paystackReference`, `expiresAt`, `status` | **NONE (0 indexes!)** | Yes | Missing indexes on `vendorId`, `productId`, `{ status, expiresAt }`, `paystackReference`. Duplicates `AdModel` & `Product.activeBoost`. |

#### C. Categories (4 Models — Duplicated Hierarchy)
- `Category` (`categoryModel.js`): Self-referencing tree (`parent`, `ancestors[]`, `level`, `path`). **DEAD (0 refs)**.
- `MainCategory` (`mainCategory.js`), `SubCategory` (`subCategory.js`), `SubSubCategory` (`subSubCategory.js`): Active 3-level flat hierarchy (`slug` unique on each). **Flaws:** No `timestamps` on any of the 3; `SubCategory.mainCategory` and `SubSubCategory.subCategory` have **no indexes**.

#### D. Orders, Reviews, Wishlist, Coupons, Disputes, Reports (6 Models)
- `Order` (`orderModel.js`): `orderNumber` (unique), `user -> User`, `vendorId -> Vendor`, `items[]` (contains **dangling `ref: "Subscription"`** at line 24), `shippingAddress`, `totalPrice`, 4 overlapping status fields (`status`, `parentStatus`, `fulfillmentStatus`, `subOrders[].status`), 3 overlapping payment fields (`isPaid`, `paymentStatus`, `paymentInfo.status`), `escrow`, `commission`, `subOrders[]`, `timestamps: true`.
  - **HIGH Flaws:** Pre-save `orderNumber` hook (`lines 243-265`) uses `findOne().sort({ orderNumber: -1 })` + increment -> race condition (`E11000`) under concurrent checkouts. Missing indexes on `{ "subOrders.vendorId": 1, "subOrders.status": 1 }` and `{ status: 1, deliveredAt: 1, "commission.payoutStatus": 1 }`.
- `Review` (`reviewModel.js`): `user -> User`, `product -> Product`, `rating` (1–5), `comment`, `title`, `images[]`, `videos[]`, `isVerifiedPurchase`, `helpfulCount`, `helpfulUsers[]` (unbounded), `status` (`pending|approved|rejected|flagged`). Unique `{ user: 1, product: 1 }`, `{ product: 1, status: 1 }`. **Missing `timestamps: true` (`updatedAt`)**.
- `Wishlist` (`wishlistModel.js`): `user -> User` (unique), `items: [{ product, variant, addedAt }]`, `isPublic`, `timestamps: true`.
- `CouponCode` (`couponCodeModel.js`): `name` (unique), `value`, `type` (no enum), `validityStart/End`, `status` (no enum), `vendorId -> Vendor` (**no index**), `selectedProducts[]`. **BUG:** `createdAt: { default: Date.now() }` evaluates once at startup! No usage limits or per-user redemption tracking.
- `Dispute` (`disputeModel.js`): `orderId`, `customerId`, `vendorId`, `reason`, `evidence[]`, `claimAmount`, `status`, embedded `messages[]` (unbounded), `adminDecision`, `isFraudFlagged`, `timestamps: true`. Indexed well.
- `Report` (`reportModel.js`): `reporterId -> User`, `targetType` (`product|vendor` only), `targetId`, `reason`, `status`, `reviewedBy -> Admin`, `timestamps: true`. Indexed on `{ reporterId, targetId }`, `{ status, createdAt }`.

#### E. Wallets, Payments, Withdrawals & Subscriptions (10 Models)
- `Wallet` (`walletModel.js`): `vendor` (unique), `totalRevenue`, `pendingBalance`, `availableBalance`, `totalWithdrawn`, `refundClawbacks`, `totalCommissionDeducted`. **Flaw:** `availableBalance` recalculated in `pre("save")` hook — atomic `$inc`/`updateOne` calls bypass it and cause balance drift.
- `WalletTransaction` (`walletTransactionModel.js`): `walletId`, `type` (15-value enum), `amount`, `fee`, `netAmount`, `referenceId`, `status`, `balanceAfter`, `timestamps: true`. Indexed on `{ walletId, createdAt }`, `type`, `status`, `referenceId`.
- `CustomerWallet` (`customerWalletModel.js`): `userId` (unique), `balance`, `pendingBalance`, **unbounded embedded `transactions[]`** with **dangling `ref: "Return"`** (no `Return` model exists).
- `WithdrawalRequest` (`withdrawalRequestModel.js`): `vendorId`, `amount`, `fee`, `netAmount`, plaintext `bankAccountDetails`, `status`, `paystackTransferId`, `processedBy`, `reference` (**missing unique index**).
- `VendorPayment` (`vendorPaymentModel.js`): `vendor`, `type`, `amount`, `paystackReference` (unique), `paymentStatus`, `approvalStatus`, obsolete `subscription` subdoc (`'intro-3-months'|'standard'`). Missing indexes on `vendor`, `paymentStatus`, `approvalStatus`.
- `PlatformBankInfo` (`platformBankInfoModel.js`): Singleton (`singleton: "platform"`, unique) storing settlement bank details.
- `SubscriptionPlan`, `VendorSubscription`, `SubscriptionHistory`, `SubscriptionPayment`: 4-model vendor SaaS subsystem (well-indexed, but conflicts with `Vendor.subscription` and `VendorPayment.subscription`; **entirely obsolete under future centralized model**).

#### F. Messaging, Notifications, Loyalty, Referrals, Newsletter (7 Models)
- `Conversation` (`conversationModel.js`): Legacy untyped `members: Array` + `participants[]`, `unreadCounts: Map`. **0 indexes!**
- `Message` (`messageModel.js`): `conversationId` (**String, not ObjectId!**), `sender` (**String!**), `text`, `images`, `readBy[]`. **0 indexes!** (Missing critical `{ conversationId: 1, createdAt: -1 }`).
- `Notification` (`notificationModel.js`): `userId`, `target` (`admin|user|vendor`), `type`, `message`, `isRead`. Indexed.
- `VendorNotification` (`vendorNotificationModel.js`): `vendor`, `type`, `message`, `isRead`. **0 indexes!** Duplicates `Notification`.
- `Loyalty` (`loyaltyModel.js`): `userId` (unique), points, `vipLevel`, `referralCode` (duplicates `User.referralCode`), **unbounded embedded `transactions[]`**.
- `Referral` (`referralModel.js`): `referrerId`, `refereeId`, `referralCode` (**BUG: `unique: true`** prevents one referrer's code from generating multiple `Referral` records for multiple referees!).
- `Newsletter` (`newsletterModel.js`): `email` (unique), `isActive`, `timestamps: true`.

#### G. Services, Jobs, Ads, Settings, Audit & Webhooks (8 Models)
- `Service` (`serviceModel.js`) & `Job` (`jobModel.js`): Simple admin CRUD models, **0 indexes**. Obsolete under future model ("no general services marketplace").
- `JobApplication` (`jobApplicationModel.js`): Unique `{ jobId, applicantId }`; stores applicant PII & `resumeUrl`.
- `Bid` (`bidModel.js`) & `Ad` (`AdModel.js`): **DEAD (0 refs)**. `Ad` has a TTL index `{ expiresAt: 1 }, { expireAfterSeconds: 0 }` that would permanently delete financial records on expiry.
- `SiteSetting` (`siteSettingModel.js`): Global config (`deliveryFees`, `rankingWeights`, `featureFlags`, `boostTiers`, `vendorRegistration`). Lacks singleton uniqueness constraint.
- `AuditLog` (`auditLogModel.js`): `action`, `entity`, `entityId`, `performedBy: { type, id, email, name }`, `changes`, `ip`, `userAgent`. **CRITICAL Mismatch:** `payoutService.js:105-113` passes `performedBy: admin._id` (ObjectId) instead of the object subdocument, causing `CastError` and aborting manual withdrawal approvals!
- `FailedWebhook` (`failedWebhookModel.js`): `event`, `payload`, `error`, `status`. **0 indexes** (queried by `status` and `payload.data.reference` in `paystackReconciliation.js`).

### 5.2 Future Social-Commerce Compatibility & Recommended Database Architecture

**Current Database Compatibility Verdict:** The existing MongoDB schema can support ~30% of the future platform's data needs (basic users, products, 3-level categories, reviews, orders, notifications, reports) — and **0%** of the social graph, social publishing, manufacturer discovery, or private supplier/procurement workflows.

**Recommended Future Database Architecture (Do Not Modify Existing DB Now):**
- **Primary Relational Store (PostgreSQL via Prisma or Drizzle — Strongly Recommended for New Platform):**
  - **Identity & Social Profiles:** Single `users` table (`id`, `clerk_user_id`, `handle` unique, `display_name`, `bio`, `avatar_url`, `cover_url`, `role`, `is_verified`, `status`, `follower_count`, `following_count`, `created_at`).
  - **Social Graph & Publishing:** `follows` (`follower_id`, `following_id`, PK), `posts` (`id`, `author_id`, `body`, `media_json`, `visibility`, `moderation_status`, counters), `post_product_tags` (`post_id`, `product_id`), `comments` (`id`, `post_id`, `author_id`, `parent_id`), `reactions` (`user_id`, `target_type`, `target_id`, `kind`, unique), `reposts` (`user_id`, `post_id`, unique).
  - **Centralized Commerce & Inventory:** Unified `products` + `product_variants` (drop parallel `Sale` collection; use `promotions`/`discounts` tables), `categories` (closure table or `ltree`), `warehouses`, `inventory_levels` (unique `(variant_id, warehouse_id)`), `inventory_ledger` (append-only stock movements).
  - **Public Manufacturer Discovery vs. Private Procurement:**
    - Public: `manufacturers` (`id`, `slug`, `name`, `country`, `logo_url`, `story`, `certifications`, `is_public`), `brands`, `product_manufacturer_links`.
    - Private (Admin-only schema/permissions): `suppliers`, `supplier_contacts`, `sourcing_records` (`product_variant_id`, `supplier_id`, `unit_cost`, `moq`, `lead_time_days`, `currency`), `purchase_orders`, `po_items`.
  - **Orders, Payments & Ledger:** ACID-compliant `orders`, `order_items`, `payments` (unique `provider_reference`), `refunds`, `payment_webhook_events` (idempotency table).
  - **Reviews, Notifications & Moderation:** `reviews` (unique `(user_id, product_id)`), `review_votes`, `notifications` (grouped/aggregated), `moderation_reports` (`target_type`: `post|comment|review|user|product`), `moderation_actions`, `audit_logs` (append-only).
- **Search & Feed Infrastructure:** PostgreSQL full-text/pgvector or Meilisearch/Typesense for product & post search; Upstash Redis for feed caching, rate limiting, and Socket.io pub/sub adapter.

---

## 6. Backend & API Audit

### 6.1 Mounted Route Prefixes (`backend/server.js`)
35 route modules are mounted across 33 URL prefixes (with `/api/vendors` stacking 3 routers: `vendorConversationRoutes`, `vendorAnalyticsRoutes`, `vendorRoutes`). **4 route files are completely unmounted dead code:** `routes/categoryRoutes.js`, `routes/adminSubscriptionRoutes.js`, `routes/vendorBankRoutes.js`, and `routes/uploadRoutes.js` (uses ESM `import` syntax in a CJS project).

### 6.2 Domain-by-Domain Endpoint Audit

| Domain & Prefix | Key Endpoints | Auth / Authz | Validation & Error Handling | Verified Working? | Future Business Model Need |
|---|---|---|---|---|---|
| **Temp Debug Routes** (`server.js:242-410`) | `GET /api/debug-gross-sales`, `/api/debug-wallet`, `/api/fix-wallet`, `/api/debug-order-numbers`, `/api/debug-order-update`, `/api/test-update-status` | **NONE (CRITICAL)** | None; leaks stack traces & mutates DB on `GET` | Yes (dangerously) | **DELETE IMMEDIATELY** |
| **Products & Reviews** (`/api/products`) | `GET /`, `/search`, `/ranked`, `/official`, `/discover`, `/trending`, `/best-sellers`, `/top-rated`, `/new-arrivals`, `/recommendations`, `/:id`, `/:id/similar`, `/frequently-bought/:id`, `/:vendorId/products`; `POST /reviews` (`isAuthenticated`); `POST /create-product`, `PUT /update-product/:id`, `DELETE /:id` (`isVendor`) | Public reads; `isVendor` on writes; **CRITICAL IDOR** on `updateProduct`/`deleteProduct` (no ownership check!) | Minimal; `GET /` leaks unapproved products; `GET /official` **BROKEN** (calls non-existent `rankingEngine.getRankedProducts()`); `GET /recommendations` **DEAD** (no auth -> `req.user` always null) | Partially broken | **KEEP (REFACTOR):** Move writes to Admin-only centralized catalog; keep & harden reviews & discovery. |
| **Categories & Brands** (`/api/categories`, `/api/subcategories`, `/api/sub-subcategories`, `/api/brands`) | `GET/POST/PUT/DELETE` on all 4 prefixes | **NONE on `POST/PUT/DELETE` (CRITICAL!)** | Minimal; `DELETE /api/brands/:id` **BROKEN** (`brand.remove()` removed in Mongoose 8); unbounded `.find()`; duplicated under `/api/admin/*` | Partially broken & insecure | **KEEP PUBLIC READS ONLY:** Delete public write routes; keep admin CRUD. |
| **Sales** (`/api/sales`) | `GET /`, `/:id`; `POST /create-sale`, `GET /vendor/:id`, `PUT /sale/:id`, `DELETE /sale/:id` (`isVendor`) | `isVendor` | **HIGH:** `updateSale` uses `Object.assign(sale, req.body)` (mass assignment); `getAllVendorSales` has IDOR + N+1 + DB writes in GET; `getAllSales` unbounded | Works with major flaws | **REMOVE / MERGE** into centralized product discounts/promotions. |
| **Users** (`/api/users`) | `GET /me`, `POST /sync`, `GET /get-user-info/:id` (**NO AUTH**), `PUT /update-user-info`, `PUT /update-avatar/:id` (**IDOR**), addresses, payment methods, wishlist, `PUT /follow/:vendorId`, `PUT /unfollow/:vendorId` | `isAuthenticated` except `/get-user-info/:id` | **CRITICAL:** `/get-user-info/:id` dumps full User PII unauthenticated + missing `return` on 400 (`ERR_HTTP_HEADERS_SENT`). `updateUserAvatar` has no ownership check and mutates `Vendor`/`Admin` too! | Works with critical security bugs | **KEEP (REFACTOR):** Expand into public profiles & User↔User follow system. |
| **Vendors & Applications** (`/api/vendors`) | Public `GET /`, `/:id` (**leaks bank info!**); `/apply` (`isAuthenticated`); `/apply/status/:id`, `/apply/pay/:id`, `/verify-payment` (**NO AUTH**); `PUT /update-avatar/:id`, `/update-banner/:id`, `POST/PUT /:vendorId/bank-info` (**CRITICAL IDOR**); admin review routes (`isAdmin`) | Severe gaps | **HIGH:** `GET /verify-payment` chains `adminDeleteApplication` without `isAdmin`; `updateVendorAvatar`/`Banner`/`BankInfo` lack ownership checks; public `GET` leaks `vendorBankInfo` & `recipientCode` | Works with critical flaws | **REMOVE** (no public vendor registration in future model). |
| **Orders** (`/api/orders`) | `POST /`, `PUT /:orderId/cancel`, `GET /my/:orderId`, `GET /user-orders/:userId` (`isAuthenticated`); `GET /vendor-orders/:vendorId`, `PUT /update-status/:orderId`, `GET /:orderId`, `DELETE /:orderId`, `GET /vendor-suborders/all` (`isVendor`) | `isAuthenticated` / `isVendor` | **CRITICAL:** `createOrder` trusts `shippingCost`, `isPaid`, `vendorId` from `req.body`; `GET /:orderId` **BROKEN** (checks `req.user.role` under `isVendor` -> 500 TypeError); `cancelPendingOrder` deletes **paid** orders; `ALLOWED_TRANSITIONS` never enforced | Partially broken & financially unsafe | **KEEP (SIMPLIFY & REBUILD CORE):** Drop multi-vendor `subOrders` & escrow; enforce strict server-side pricing & state machine. |
| **Paystack & Webhooks** (`/api/paystack`, `/api/webhooks/clerk`) | `POST /initialize`, `/verify-order-payment`, `/webhook`; `GET /banks`, `/resolve-account`, `/callback`, `/verify-vendor-payment`, `/verify-boost-payment` | **NONE** on `/initialize`, `/verify-*`, `/resolve-account` (`isAuthenticated` imported but unused!) | **CRITICAL:** Client controls `amount` & `orderId`; verify/webhook never check `amount`, `currency`, or `orderId`; webhook hashes mutated `JSON.stringify(req.body)` instead of raw buffer | Financially unsafe | **KEEP (REBUILD PAYMENT FLOW):** Harden init/verify/webhooks; add Stripe for international. |
| **Coupons** (`/api/coupons`) | `POST /create`, `GET /vendor/:vendorId`, `PUT /:id`, `DELETE /:id` (`isVendor`); `GET /:name/value` (public) | `isVendor` | **CRITICAL IDOR:** All 4 vendor routes trust `req.body.vendorId`/`req.params` with zero ownership check | Insecure | **KEEP (REFACTOR):** Convert to admin-managed centralized promo codes. |
| **Chat / Messaging** (`/api/conversations`, `/api/messages`, `/api/vendors/conversations*`, `/api/admin/conversations*`) | 4 legacy conversation routes, 2 message routes, 7 vendor routes, 5 admin routes + Socket.IO | **ZERO AUTH** on `/api/conversations/*` & `/api/messages/*`! | **CRITICAL:** Anyone can read/write all messages; `POST /api/messages/create-new-message` **BROKEN** (`req.params.conversationId` undefined); Socket.IO lacks room participant check; N+1 `resolveParticipant` | Broken & insecure | **REPLACE:** Remove legacy unauthenticated routes; redesign if DMs/support chat are needed. |
| **Boosts & Subscriptions** (`/api/boosts`, `/api/subscriptions`) | Vendor boost purchases, subscription plans, `/init-plans` (**NO AUTH**), `/webhook` (**NOT excluded from Arcjet**) | Missing `isAdmin` on `/init-plans`; `subscriptionMiddleware.js` **bypassed** | `getActiveBoosts` populates wrong field (`category`); `subscriptionService.verifyAndActivate` lacks idempotency & amount check | Broken / bypassed | **REMOVE** (no vendor subscriptions/boosts in future model). |
| **Admin, Finance & SuperAdmin** (`/api/admin`, `/api/admin/finance`, `/api/superadmin`) | ~90 routes covering users, vendors, orders, products, categories, payouts, disputes, reports, reviews, settings, admins | `isAdmin` / `requireSuperAdmin` (except `POST /api/admin/link-clerk` missing Clerk middleware -> 401) | `adminRoutes.js:190-205` badge handlers lack async error wrapper; `updateUser` mass-assigns `req.body`; `getAllVendors` N+1; duplicate withdrawal routes in `/api/wallet/admin/*` vs `/api/admin/finance/*`; `payoutService.js` `AuditLog` schema crash | Mostly works with bugs | **KEEP (PRUNE & EXTEND):** Keep catalog/order/review/report/superadmin routes; prune vendor payout/sub routes; add moderation & procurement APIs. |
| **Wallets, Loyalty, Referrals, Notifications, Disputes, Reports** | `/api/wallet`, `/api/customer-wallet`, `/api/loyalty`, `/api/referrals`, `/api/notifications`, `/api/disputes`, `/api/reports` | Protected | **CRITICAL:** `customerWalletController.fundWallet` allows free-credit replay & TOCTOU race; `Referral` unique index bug; loyalty/notifications/disputes/reports are cleanest modules | Mixed | **KEEP (HARDEN):** Keep Customer Wallet (fixed), Loyalty, Referrals, Notifications, Disputes, Reports; remove Vendor Wallet. |
| **Jobs, Services, Delivery, Settings, Support, Newsletter, Assistant** | `/api/jobs`, `/api/services`, `/api/delivery-personnel`, `/api/settings`, `/api/support/contact`, `/api/newsletter`, `/api/assistant/*` | Mixed | `deliveryPersonRoutes` & `newsletterRoutes:12` chain `isAuthenticated` + `isAdmin` (creates phantom `User` docs for admins); `contactRoutes` has unescaped HTML in email & no rate limit | Works with minor flaws | **KEEP:** Settings, Delivery, Support, Newsletter, Assistant. **REMOVE:** Services & Jobs (outside future scope). |

### 6.3 Cross-Cutting Backend Defects
- **[HIGH] Global Error Handler Precedence Bug (`backend/middleware/errorMiddleware.js:45`):**
  `const statusCode = error.statusCode || res.statusCode === 200 ? 500 : res.statusCode;`  
  Because `||` binds tighter than `?:`, *every* operational error with a truthy `error.statusCode` (400, 401, 403, 404) evaluates the ternary condition as truthy and returns **HTTP 500**.
- **[HIGH] Inconsistent Response Shapes:** Controllers alternate between `{ success, data }`, `{ error }`, `{ message }`, raw arrays, and `{ products, pagination }`, forcing brittle client-side parsing.
- **[MEDIUM] Zero Request Schema Validation:** No Joi/Zod validation middleware; controllers do ad-hoc `if (!field)` checks and pass raw `req.body` into Mongoose queries or `Object.assign`.

---

## 7. Frontend Audit (`frontend/` & `frontend-admin/`)

### 7.1 Customer Storefront & Vendor Portal (`frontend/`)
- **Architecture:** Next.js `^14.2.35` (Pages Router, 65 pages), React `18.3.1`, JavaScript, Redux Toolkit (14 registered slices + 1 orphaned `storeSlice.js`), Clerk + legacy NextAuth overlap, Tailwind/Radix (26 primitives) + MUI (`@mui/material`, `@mui/joy`, `@mui/x-data-grid`). `reactStrictMode: false` (`frontend/next.config.mjs:10`).

| Area | Key Files | Findings & Severity |
|---|---|---|
| **Homepage** | `frontend/src/pages/index.js`, `components/home/*` | **[HIGH]** `getServerSideProps` fetches `/api/products`, `/api/categories`, `/api/sales` on every request with zero caching/ISR, computes derived arrays, and **discards them** — never rendering them. Instead, the client mounts 12 independent widgets (`SalesCarousel`, 4× `CategoryShowcaseGrid`, 7× `RankedCarousel`), triggering a 12-request client waterfall on every load. |
| **Navigation & Search** | `Header.js`, `HeaderUpper.js`, `HeaderBottom.js` | **[HIGH]** Desktop search (`HeaderUpper.js:132`) links product results to `/deals/${product._id}` instead of `/product/${product._id}`. Both headers route profile icon to `userInfo?.avatar?.url ? "/user/profile" : "/user/login"` (`HeaderUpper.js:254`, `HeaderBottom.js:185`), sending signed-in users without avatars to login.<br>**[MEDIUM]** `Header.js:17-21` dispatches `fetchCategories()` whenever `categories.length === 0` with `categories` in the dep array (infinite loop if API returns `[]`). |
| **Product Listings & Filtering** | `pages/products.js`, `FilteredProductGrid.js`, `ProductFilterSidebar.js` | **[MEDIUM]** Good UX (server pagination, seeded PRNG, skeleton loaders, mobile filter drawer), but `products.js` only SSRs categories while products fetch client-side (weak SEO) and uses raw `axios` instead of `axiosInstance`. |
| **Product Details & Reviews** | `pages/product/[id].js` (1,031 lines), `pages/deals/[id].js`, `components/user/review.js` | **[CRITICAL — Stored XSS]** `product.description` (`pages/product/[id].js:669`) and `sale.description` (`pages/deals/[id].js:380`) render unsanitized HTML via `dangerouslySetInnerHTML` even though `dompurify` is installed.<br>**[MEDIUM]** Monolithic 1,031-line detail page; `review.js:60` redirects on `!userInfo?.email` (races `AuthSync`) and uses `alert()`. |
| **Cart & Checkout** | `cartSlice.js`, `Cart.js`, `pages/checkout/*`, `PaystackCheckout.js` | **[HIGH]** `cartSlice.js:17-51` (`fetchCartItems`, `saveCartItems`) references undeclared `axios` and `res.data` (runtime crash if called). `pages/checkout/index.js:9-15` redirects immediately if Redux `userInfo` is null (races `_app.js` `AuthSync`).<br>**[MEDIUM]** Mixes MUI `Stepper` with Tailwind; cart is localStorage-only (`JSON.parse` without `try/catch`). |
| **Auth Pages & Middleware** | `src/middleware.js`, `_app.js`, `pages/user/login.js`, `register.js`, `pages/api/auth/[...nextauth].js` | **[HIGH]** `middleware.js` omits 6 user routes (`/user/address`, `change-password`, `loyalty`, `payment-method`, `referrals`, `reviews`) and checks `/user/track-order` instead of `/user/orders/track-order`. `login.js` & `register.js` ignore `?next=` set by middleware.<br>**[HIGH]** `userSlice.js:85-86` logs plaintext reset tokens & passwords to `console.log`.<br>**[MEDIUM]** Active NextAuth `<SessionProvider>` + `[...nextauth].js` runs alongside Clerk. |
| **Order History & Profile** | `ProfileContent.js`, `AllOrders.js`, `OrderDetails.js`, `track/[id].js` | **[MEDIUM]** Clean loading/empty states in `AllOrders.js`, but `ProfileContent.js` still shows a legacy password-change form under Clerk; `track/[id].js` pulls in `@mui/material` + 7 MUI icons; raw `<img>` tags used. |
| **Vendor Dashboard** | `pages/vendor/*` (25 routes), `components/vendor/*` (23 components) | **[CRITICAL — Stored XSS]** `AllProducts.js:458` and `AllSaleProducts.js:484` render unsanitized `dangerouslySetInnerHTML`.<br>**[MEDIUM]** `withVendorAuth.js` refetches `/api/vendors` on every mount. Entire portal will be **decommissioned** under the future centralized model. |
| **Responsiveness & Accessibility** | `_app.js`, `_document.js`, `Footer.js`, `Cart.js` | **[HIGH — WCAG 1.4.4]** `_app.js:93` sets `maximum-scale=1, user-scalable=0`, disabling pinch-to-zoom on mobile.<br>**[MEDIUM]** Skip-to-content link in `_document.js:17` (`#main-content`) has no matching `<main id="main-content">` on `index.js`; social links lack `aria-label`; widespread `text-[8px]`/`text-[9px]`/`text-[10px]` on mobile; modals/drawers lack focus traps. |

### 7.2 Admin Dashboard (`frontend-admin/`)
- **Architecture:** Next.js `^15.5.20` (Pages Router, 30 pages), React `19.0.0`, JavaScript, Redux Toolkit (8 slices; `adminSlice.js` is a **2,083-line monolith**), Tailwind v3 + conflicting `@tailwindcss/postcss` v4, `eslint.ignoreDuringBuilds: true`.

| Area | Key Files | Findings & Severity |
|---|---|---|
| **Auth & Route Protection** | `middleware.js`, `pages/_app.js`, `pages/auth/register.js`, `redux/brandSlice.js`, `categorySlice.js` | **[CRITICAL]** Zero server-side route protection: `middleware.js` calls bare `clerkMiddleware()` with no `auth.protect()`, and zero pages use `getServerSideProps`. **6 admin pages** (`admin/boosts`, `admin/jobs`, `delivery-personnel`, `services/*`) omit `withAdminAuth` — any signed-in non-admin Clerk user can render `/admin/boosts` and `/admin/jobs`.<br>**[HIGH]** `/auth/register` is whitelisted as public and calls legacy `POST /api/admin/register`. `brandSlice.js` and `categorySlice.js` use raw `axios` (omitting Clerk Bearer token). `/auth/forgot-password` and `/auth/reset-password/[token]` are blocked by `AuthGuard`. |
| **Functional Bugs & Stubs** | `pages/inbox.js`, `siteSettingsSlice.js`, `applications/[id].js`, `delivery-personnel/index.js`, `BankOverview.js`, `AnalyticsOverview.js`, `DashboardHeader.js` | **[HIGH]** `pages/inbox.js` calls `useSocket()` but `SocketProvider` is **never mounted** in `_app.js` (real-time broken). `siteSettingsSlice.js:27-33` fails to `JSON.stringify` `vendorRegistration` & `boostTiers` into `FormData` (`"[object Object]"`). `applications/[id].js:94-107` sends wrong payload key (`notes` vs `reason`), checks wrong Redux action type, and redirects to `/vendor-applications` (404).<br>**[MEDIUM]** `delivery-personnel` renders hardcoded `mockDeliveries` ("John Doe", "Sarah Smith"); `DashboardHeader` `⌘K` search is unimplemented & `/profile` link 404s; `DashboardHero` links to `/disputes/[id]` (404) & spins infinitely if stats fail; `BankOverview` renders duplicate KPI field & dead "Export Report" button; `AnalyticsOverview` has dead "Export Data" button; **zero Audit Log viewer UI**. |
| **Duplication & UX** | `frontend-admin/` vs `frontend/` | **[MEDIUM]** 41 of 87 files duplicated from `frontend/`; duplicate `/jobs` vs `/admin/jobs` pages with incompatible schemas; illegible `text-[6px]`–`text-[9px]` mobile typography. |

### 7.3 Frontend Reusability Summary
- **Reuse:** `components/ui/*` (26 shadcn/Radix primitives — extract into a shared monorepo package), `ErrorBoundary.js`, `ReportModal.js`, `Breadcrumbs.js`, `FilteredProductGrid.js` + `ProductFilterSidebar.js` (adapted to URL params), `PaystackCheckout.js`, `axiosInstance.js`, `statusUtils.js`, `format.js`, Admin `ManageAdmins`, `PlatformBankingInfo`, `CategoryManagement`, `AllOrdersTable`, `AllReviewsTable`, `AllReportsTable`.
- **Refactor:** Unify `ProductCard`/`MinimalProductCard`, split `pages/product/[id].js` and sanitize HTML, merge `HeaderUpper`/`HeaderBottom`, fix `cartSlice.js`, split `adminSlice.js`, wire `SocketProvider`.
- **Remove/Replace:** All MUI components, NextAuth stack, entire `pages/vendor/*` & `components/vendor/*`, admin vendor/subscription/boost/payout pages, `pages/index.js` (replace with social-commerce feed), dead scripts & unused packages.

---

## 8. Payment & Financial Audit

**Verdict: UNSAFE FOR PRODUCTION IN CURRENT STATE.** Multiple immediately exploitable critical vulnerabilities exist across Paystack initialization, verification, webhooks, order creation, customer wallet funding, escrow release, and withdrawals.

| ID | Severity | Location | Finding | Recommended Action |
|---|---|---|---|---|
| **F-01** | **CRITICAL** | `backend/routes/paystackRoutes.js:30`, `paystackController.js:12-37` (`initializePayment`) | **Unauthenticated client-controlled amount & orderId:** `POST /api/paystack/initialize` has no auth (`isAuthenticated` is imported on line 4 but unused) and forwards `req.body.amount` & `orderId` directly to Paystack without fetching the order. Anyone can initialize a ₦1 payment for an expensive order. | Require `isAuthenticated`, fetch `Order` owned by `req.user._id`, compute `Math.round(order.totalPrice * 100)` server-side, store unique reference on order. |
| **F-02** | **CRITICAL** | `paystackController.js:288-598` (`handleWebhook`), `:600-694` (`verifyOrderPayment`), `paystackReconciliation.js:57-131`, `subscriptionService.js:161-322`, `vendorApplicationController.js:314-389` | **Missing amount, currency & reference checks:** None of these handlers verify `paymentData.amount === Math.round(expected * 100)`, `paymentData.currency === 'NGN'`, `paymentData.metadata.orderId === orderId`, or global reference uniqueness. A ₦1 payment or replayed reference marks any order/subscription as paid. | Enforce strict amount, currency, metadata-target matching, and globally unique `paymentReference` index on every verify/webhook path. |
| **F-03** | **CRITICAL** | `customerWalletController.js:33-54, 85-131` (`fundWallet`, `deductFromWalletInternal`, `deductFromWallet`) | **Free wallet credits & double-spend:** `fundWallet` accepts *any* successful Paystack reference (including already-paid orders or other users' references) without checking `metadata.type`/`metadata.userId`, uses non-atomic per-wallet idempotency (TOCTOU race), and `deductFromWalletInternal` uses read-then-write (concurrent double-spend). | Enforce `metadata.type === 'wallet_funding'` & `userId` match; use global unique payment-reference table; use atomic `findOneAndUpdate({ userId, balance: { $gte: amount } }, { $inc: { balance: -amount } })`. |
| **F-04** | **CRITICAL** | `orderController.js:30-270` (`createOrder`) | **Price tampering, client `isPaid`, arbitrary `vendorId`:** Accepts `shippingCost` (negative value reduces `totalPrice` to ≤ 0), `isPaid: true` (marks order paid on creation), `item.vendorId` (attributes items to another vendor), and non-integer `quantity` (`0.001`). Non-variant stock decrement lacks `$gte` guard (overselling). | Derive `vendorId` and prices strictly from DB; compute `shippingCost` server-side; force `isPaid: false`; require integer `quantity >= 1`; use atomic `$gte` stock decrements in a transaction. |
| **F-05** | **CRITICAL** | `backend/server.js:241-410` | **Unauthenticated debug routes mutating wallets & orders:** `GET /api/debug-order-update` marks orders `delivered` and credits vendor wallets; `GET /api/fix-wallet` overwrites wallet revenue/pending balances. | Delete all 6 debug routes immediately. |
| **F-06** | **CRITICAL** | `commissionService.js:12-155`, `subscriptionService.js:161-322`, `paystackController.js:564-580`, `adminController.js:412-447` | **Missing idempotency / double-credit:** Concurrent webhook + client verify can credit vendor wallets twice; replaying `GET /api/subscriptions/callback?reference=...` extends expiry & resets promo credits repeatedly; replayed `transfer.failed` webhook subtracts `totalWithdrawn` repeatedly; repeated `refund_approved` double-credits customer wallet & double-clawbacks vendor. | Use atomic conditional state-transition locks (`{ _id, paymentStatus: { $ne: 'paid' } }`), unique `(referenceId, type)` indexes, and MongoDB/SQL transactions. |
| **F-07** | **CRITICAL** | `paystackController.js:290-297`, `subscriptionController.js:116-125`, `server.js:131,137,145-148` | **Broken Paystack webhook HMAC verification:** Webhooks run after `bodyParser.json()` and `sanitizeInput()` (which mutates `req.body`!), then hash `JSON.stringify(req.body)` and compare with `!==` (non-timing-safe). `/api/subscriptions/webhook` is also NOT excluded from Arcjet bot blocking. | Capture raw body (`bodyParser.raw` or `verify` hook), compute HMAC over raw Buffer, compare with `crypto.timingSafeEqual`, and exclude all webhook endpoints from Arcjet. |
| **F-08** | **HIGH** | `orderController.js:6,21-26,357-452`, `cron/payoutJobs.js:10-57` | **Escrow drain & double release:** `ALLOWED_TRANSITIONS` is defined but never enforced — vendors can toggle `delivered ↔ processing` to drain `pendingBalance` repeatedly. Furthermore, `updateOrderStatus` releases `pendingBalance` on delivery while leaving `order_credit` tx `pending`, so `payoutJobs.js` releases it a *second* time 24h later. (Also broken named import `const { Wallet }` on line 6.) | Enforce strict state machine; atomically mark `order_credit` tx `cleared` in one place only. |
| **F-09** | **HIGH** | `orderController.js:630-676` (`cancelPendingOrder`) | **Paid order deletion:** Deletes any order with `status === 'pending'`, even after Paystack sets `paymentStatus: 'paid'` (since Paystack sets `status: 'pending'`), without reversing escrow. | Reject cancellation if `paymentStatus === 'paid'` or `isPaid === true`. |
| **F-10** | **HIGH** | `walletController.js:75-150,205-225`, `payoutService.js:105-115`, `cron/payoutJobs.js:60-91`, `adminFinanceController.js:171-206` | **Withdrawal races, duplicate weekly cron & `AuditLog` crash:** Concurrent withdrawal requests bypass balance check; weekly cron creates duplicate `WithdrawalRequest`s for full balance without checking existing pending requests; `payoutService.js` passes `performedBy: admin._id` (ObjectId) instead of object -> `CastError` aborts payout approval; `forceReverseTransaction` doesn't check `netAmount > 0`. | Atomically reserve funds on request; fix `AuditLog` `performedBy` schema; deduplicate weekly cron; validate sign in `forceReverseTransaction`. |

---

## 9. Authentication & Security Audit (OWASP-Focused)

| ID | Severity | OWASP Category | Location | Finding & Recommended Action |
|---|---|---|---|---|
| **S-01** | **CRITICAL** | A01 Broken Access Control | `backend/server.js:241-410`, `mainCategoryRoutes`, `subCategoryRoutes`, `subSubCategoryRoutes`, `brandRoutes`, `conversationRoutes`, `messageRoutes` | **Unauthenticated public write/read endpoints:** 6 debug/mutation routes in `server.js`, all `POST/PUT/DELETE` on categories/subcategories/sub-subcategories/brands, and all `/api/conversations/*` & `/api/messages/*` endpoints have **zero authentication**. **Action:** Delete debug routes; add `isAdmin` to catalog mutations; remove legacy unauthenticated chat routes. |
| **S-02** | **CRITICAL** | A01 Broken Access Control (IDOR) | `vendorController.js:303,349,432-476,502-519`; `productController.js:350,490`; `couponCodeController.js:8,61,113,129`; `userController.js:245`; `server.js:503-559` | **Widespread IDORs:** Any vendor can overwrite another vendor's payout bank info (`/:vendorId/bank-info`), products, coupons, avatar, banner, or notifications. Any user can overwrite another user/vendor/admin's avatar. Socket.IO `join-conversation` & `send-message` never verify room membership. **Action:** Derive actor ID from `req.user`/`req.vendor` (never `req.params`/`req.body`) and enforce resource ownership + Socket room checks. |
| **S-03** | **CRITICAL** | A01 / A02 Sensitive Data Exposure | `userRoutes.js:41` (`getUser`), `vendorRoutes.js:99,101` (`getAllVendors`, `getVendorInfo`), `userModel.js:22`, `vendorModel.js:27`, `adminModel.js:22` | **Unauthenticated PII & bank leaks + password hashes:** `GET /api/users/get-user-info/:id` leaks full User PII unauthenticated; public vendor endpoints return `vendorBankInfo`, `recipientCode`, `clerkUserId`, email, phone; `password` lacks `select: false` across all 3 auth models. **Action:** Authenticate user info endpoint; enforce strict `.select()` allowlists on public routes; add `select: false` to all `password` fields. |
| **S-04** | **CRITICAL** | A03 Injection (Stored XSS) | `frontend/src/pages/product/[id].js:669`, `deals/[id].js:380`, `AllProducts.js:458`, `AllSaleProducts.js:484` | **4 Stored XSS sinks:** Unsanitized `dangerouslySetInnerHTML` renders raw Quill HTML despite `dompurify` being installed. **Action:** Sanitize with `DOMPurify.sanitize()` before rendering (and sanitize server-side on write). |
| **S-05** | **CRITICAL** | A01 Broken Access Control | `frontend-admin/middleware.js`, `pages/admin/boosts.js`, `admin/jobs.js`, `delivery-personnel/index.js`, `services/*` | **Zero server-side admin protection & 6 unguarded pages:** `frontend-admin/middleware.js` has no `auth.protect()`; 6 admin pages omit `withAdminAuth`; `/auth/register` is publicly accessible. **Action:** Enforce Clerk `auth.protect()` + role check in Next.js middleware, remove `/auth/register`, wrap all pages. |
| **S-06** | **HIGH** | A03 Injection / A05 Misconfig | `backend/server.js:117-132`, `utils/security.js:164-209` | **Middleware ordering disables NoSQL filter & token blacklist:** `checkTokenBlacklist` (line 117) and `preventNoSQLInjection` (line 122) run *before* `cookieParser()` (line 130) and `bodyParser.json()` (line 131), so `req.cookies` and `req.body` are always `undefined`. **Action:** Move parsers above security middleware; adopt `express-mongo-sanitize` + Zod. |
| **S-07** | **HIGH** | A07 Auth Failures | `authMiddleware.js:42-48,145-157`, `clerkWebhookController.js:25-50`, `adminController.js:1730-1766`, `userController.js:192-209` | **Account takeover via unverified email linking:** Clerk `clerkUserId` auto-binds by email without checking `verification.status === 'verified'` or whether `clerkUserId` is already bound. `updateUserProfile` lets users change email without verification and propagates it to `Vendor`/`Admin`. **Action:** Require verified Clerk email, forbid overwriting existing `clerkUserId`, sync email only via signed Clerk webhooks. |
| **S-08** | **HIGH** | A05 Security Misconfiguration | `backend/server.js:84-92` | **Wildcard CORS with credentials:** `/\.vercel\.app$/` regex with `credentials: true` allows any attacker-hosted Vercel app to issue authenticated cross-origin requests. **Action:** Whitelist exact deployment origins only. |
| **S-09** | **HIGH** | A02 / A07 Secrets Hygiene | Git-tracked scripts: `backend/check_db.js`, `createAdmin.js`, `createVendor.js`, `reset_user.js`, `reset_vendor.js`, `testLogin.js`, `testVendorProfile.js`; `frontend/src/redux/slices/userSlice.js:85-86` | **Hardcoded credentials in tracked scripts & password logging:** Multiple tracked backend scripts embed credentials/DB URIs; `userSlice.js` logs plaintext reset tokens & passwords; `paystackController.js:61` logs full payment/card metadata. **Action:** Purge credentials from Git history, rotate all exposed secrets/passwords, remove sensitive `console.log`s. |
| **S-10** | **HIGH** | A01 / A04 Insecure Uploads & SSRF | `vendorApplicationController.js:83-99`, `routes/jobRoutes.js:18`, `saleRoutes.js:10`, `userRoutes.js:32`, `utils/uploadImages.js:41` | **Public KYC uploads, unfiltered Multer, URL ingestion:** KYC IDs uploaded publicly to Cloudinary (never deleted); `jobRoutes`, `saleRoutes`, `userRoutes` lack MIME/size filters; zero magic-byte validation; `uploadImages.js:41` forwards arbitrary `http(s)://` URLs to Cloudinary. **Action:** Use authenticated/private Cloudinary delivery + signed URLs for sensitive docs; centralize Multer with size/MIME + `sharp` magic-byte checks; disallow arbitrary remote URL strings. |
| **S-11** | **MEDIUM** | A03 / A05 Misc | `adminController.js:200`, `saleController.js:233`, `paystackController.js` (URL interpolation), `assistantAuth.js:9`, `utils/security.js:27` | Mass assignment via `Object.assign(..., req.body)`; unvalidated `reference`/`account_number` interpolation into Paystack URLs (no arbitrary-host SSRF found, only path/query injection on `api.paystack.co`); non-timing-safe `X-Assistant-Token` check; Upstash rate limiting bypassed when `NODE_ENV !== 'production'` and fails open. **Action:** Explicit field allowlists, strict regex + `encodeURIComponent`, `crypto.timingSafeEqual`, enforce rate limiting in staging/prod. |

---

## 10. Social-Commerce Readiness Audit (Capability Matrix)

| Proposed Feature | Existing Implementation (Files / Models / Routes) | Reusability Classification | Required Work |
|---|---|---|---|
| **User accounts** | `User` (`userModel.js`), Clerk (`@clerk/nextjs`, `authMiddleware.js`, `clerkWebhookController.js`), `/api/users/*` | **Reusable with modifications** | Upgrade `@clerk/clerk-sdk-node` to `@clerk/express`; remove NextAuth & legacy password auth; add `select: false` on `password`; fix unverified email-binding; unify `User`/`Admin` identity or add proper RBAC. |
| **Public profiles** | Only vendor storefront `/store/[id]` (`Vendor` model) exists; `User` has no `@handle`, `bio`, `coverImage`, or public profile page (`/api/users/get-user-info/:id` is a PII leak, not a public profile) | **Needs to be built from scratch** | Add `handle` (unique), `bio`, `coverImage`, `isPublic`, `verified` fields; create safe public profile API & `/u/[handle]` pages with posts, reviews, and follower stats. |
| **Follow system** | One-way `User -> Vendor` via unbounded arrays `User.followingVendors[]` & `Vendor.followers[]` (`PUT /api/users/follow/:vendorId`) | **Needs complete replacement** | Replace embedded arrays with a dedicated `Follow` edge table/collection (`followerId`, `followingId`, unique index) supporting User↔User & User↔Manufacturer follows + atomic integer counters. |
| **Social feed** | None (homepage `frontend/src/pages/index.js` is a static product carousel grid) | **Needs to be built from scratch** | Build Following + For You / Trending feeds with cursor-based pagination, feed ranking/fan-out, and Redis caching. |
| **Posts** | None | **Needs to be built from scratch** | Build `Post` schema, rich media composer (multi-image + short-form video), product tagging (`post_product_tags`), drafts, visibility, and post detail views. |
| **Likes** | None (only `Review.helpfulUsers[]` exists as an unbounded array) | **Needs to be built from scratch** | Build polymorphic `Reaction`/`Like` table/collection (`userId`, `targetType`, `targetId`, unique) with atomic counter updates and optimistic UI. |
| **Comments** | None (only `Dispute.messages[]` and `Message` chat exist) | **Needs to be built from scratch** | Build `Comment` model with threaded replies (`parentCommentId`), pagination, mentions, likes, and moderation hooks. |
| **Reposts** | None | **Needs to be built from scratch** | Build `Repost`/`Share` model (`userId`, `postId`, optional quote text), attribution UI, and share links/OpenGraph cards. |
| **Product reviews** | `Review` (`reviewModel.js`), `POST /api/products/reviews`, `frontend/src/components/user/review.js`, `AllReviewsTable.js` | **Reusable with modifications** | Drop parallel `Sale.reviews[]`; move `helpfulUsers[]` to a `ReviewVote` collection; add `timestamps: true`; fix `review.js` auth race & `alert()`; add video review support & social feed cross-posting. |
| **Product discovery** | `FilteredProductGrid.js`, `ProductFilterSidebar.js`, `/products`, `/categories`, `/api/products/search`, `/discover`, `/trending` | **Reusable with modifications** | Fix search relevance (stop discarding `textScore` for daily MD5 hash); move filtering/sorting out of Node.js RAM into DB/search engine; unify `Product` + `Sale`; add SSR/ISR for SEO. |
| **Product ranking** | `services/rankingEngine.js` (1,176 lines), `services/badgeService.js` | **Needs complete replacement** | Current engine is tightly coupled to vendor subscriptions/boosts, has broken plan-slug mismatches, dead signals (`conversionRate`, `engagementScore`, `searchScore`), and loads all products into RAM. Redesign for centralized social-commerce signals. |
| **Manufacturer pages** | Only plain `manufacturer: String` on `Product` (`productModel.js:60`) and unused `Brand` model | **Needs to be built from scratch** | Build `Manufacturer` model (public profile, origin country, certifications, story, product links) + public `/manufacturers/[slug]` discovery pages, strictly separated from private supplier/procurement records. |
| **Product catalogue** | `Product` (`productModel.js`), `MainCategory`/`SubCategory`/`SubSubCategory`, `CategoryManagement.js`, `AllProductsTable.js` | **Reusable with modifications** | Strip `vendorId`/multi-vendor coupling & 11-type bloat; merge `Sale` into promotions/discounts; link `brandId` & `manufacturerId` as real refs; fix public unauthenticated category/brand write routes. |
| **Inventory** | Active code mutates `Product.stock` directly without `$gte` guards; `Inventory`/`InventoryMovement`/`Warehouse` models exist but are **100% dead** (with a broken unique index) | **Needs complete replacement** | Implement centralized SKU/variant inventory ledger with atomic stock reservations, warehouse tracking, low-stock alerts, and PO stock-in (plus private supplier/sourcing tables). |
| **Shopping cart** | `cartSlice.js`, `Cart.js`, `SingleCartCard.js` (localStorage-only, missing `axios` import bug) | **Reusable with modifications** | Fix missing `axios` bug and unsafe `JSON.parse`; add server-side cart persistence for cross-device sync; remove multi-vendor grouping assumptions. |
| **Checkout** | `pages/checkout/*`, `PaystackCheckout.js`, `/api/paystack/*` | **Needs complete replacement** | Current checkout/Paystack flow has critical price-tampering, unauthenticated init, and missing verification bugs, plus MUI/Tailwind mix and Nigeria-only currency. Rebuild server-authoritative checkout supporting multi-currency (Paystack + Stripe). |
| **Orders** | `Order` (`orderModel.js`), `orderController.js`, `AllOrders.js`, `AllOrdersTable.js` | **Reusable with modifications** | Strip multi-vendor `subOrders`, vendor escrow, and commission logic; fix `orderNumber` race condition; consolidate 4 status fields & 3 payment fields; enforce strict state machine. |
| **Notifications** | `Notification` (`notificationModel.js`), `VendorNotification` (duplicate), `/api/notifications/*`, Resend email | **Reusable with modifications** | Consolidate into single `Notification` model; add social event types (`like`, `comment`, `follow`, `repost`, `mention`) & grouping; enable Socket.io for `User` with Redis adapter; add Web/Mobile Push (`DeviceToken`); cache React Email templates. |
| **Content moderation** | `Report` (`reportModel.js` — `product|vendor` only), `AllReportsTable.js`, `AllReviewsTable.js` | **Reusable with modifications** | Extend `Report` to `post|comment|review|user|product`; build dedicated moderation queue with media previews, strike/shadowban/ban actions, automated image/text moderation (e.g., Sightengine/OpenAI/Perspective), and audit logging. |
| **Admin dashboard** | `frontend-admin/` (30 pages), `adminRoutes.js`, `superAdminRoutes.js`, `ManageAdmins`, `CategoryManagement`, `AllOrdersTable` | **Reusable with modifications** | Add server-side Clerk RBAC in `middleware.js`; remove vendor/subscription/boost/payout modules; fix 6 unguarded pages, `adminSlice.js` monolith, and `siteSettingsSlice` bug; add Procurement/Suppliers, Inventory, Moderation Queue, and Audit Log UI. |

---

## 11. Ranking & Recommendation Engine Audit

### 11.1 Verified Current Implementation (`backend/services/rankingEngine.js`)
The ranking engine is genuinely implemented on the backend (not merely frontend display), using a 4-tier additive formula in `RankingEngine.computeScore()` (`rankingEngine.js:861-949`):
1. **Official Flagship Tier:** `+100,000 + (officialPriority * 1,000)` for official/admin/system-vendor products.
2. **Paid Boosts & Sponsorships:** `activeBoost.rankingBonus` (`+25k` basic / `+50k` standard / `+100k` premium), legacy `promotedUntil` (`+25k * tier`), and `isSponsored` (`+10k * pkgRank`).
3. **Badges (`badgeService.js`):** `isFeatured` (`+5k`), `best_seller` (`+3k`), `trending` (`+2k`), `top_rated` (`+1.5k`), `new`/`hot`/`limited` (`+1k`), `premium_vendor` (`+800`), `flash_sale` (`+600`), `verified` (`+400`).
4. **Organic Score × Vendor Subscription Multiplier:** Weighted sum of `totalSales`, `conversionRate`, `rating`, `numReviews`, `viewCount`, `wishlistCount`, `engagementScore`, and freshness (`<30d`), multiplied by `subscriptionService.getRankingMultiplier()` (`free: 1.0` to `premium: 3.0`).
5. **Homepage Fairness Lottery (`getHomepageProducts`, lines 331–439):** Splits pinned vs. organic items and runs a daily+`sessionSeed` mulberry32 PRNG weighted draw without replacement, capped at `MAX_PER_VENDOR = 2`.

### 11.2 Verified Defects in Current Engine
- **[CRITICAL] Subscription Enforcement Bypassed (`subscriptionMiddleware.js:26-51`):** Hardcoded bypass forces every vendor to `premium` / `active`.
- **[HIGH] Plan Slug & Field Mismatches:** `rankingEngine.js:190` and `badgeService.js:114,176,215` query non-existent `Vendor.subscriptionPlan` for `bronze|silver|gold|platinum|diamond` instead of `Vendor.subscription.plan` (`free|starter|growth|business|premium`). Result: `section=subscription` returns 0 products, lottery `SUB_BONUS` defaults to `1` for all paid vendors, and `premium_vendor` badge is never awarded.
- **[HIGH] Dead Organic Signals:** `conversionRate`, `engagementScore`, and `searchScore` are **never written** anywhere in the codebase — making `getTrending()` and `getPersonalizedRecommendations()` ineffective (and `/api/products/recommendations` has no auth middleware so `req.user` is always `null`).
- **[HIGH] Broken Search Relevance (`rankingEngine.js:519-594`):** Fetches MongoDB `$meta: "textScore"`, then **discards it** and sorts in memory by `tierScore -> daily MD5 hash -> organicScore`, effectively randomizing search results daily within each tier.
- **[HIGH] `$or` Query Overwrite Bugs (`rankingEngine.js:128 vs 182`, `:987 vs 997`):** Combining `category` with `section=promoted` or `getTrending()` overwrites `query.$or` and silently drops filters.
- **[MEDIUM] Sponsored Filtering Leak (`rankingEngine.js:295-302`):** `excludeSponsored=true` fails to exclude `activeBoost` products.
- **[MEDIUM] Full-Table In-Memory Scoring + $O(N^2)$ Lottery:** Even `_dbLevelSort()` loads *all* active `Product` and `Sale` documents into Node.js memory before sorting/slicing.

### 11.3 Future Discovery System Requirements (Social-Commerce)
- **Discard:** Vendor subscription multipliers, vendor fairness caps (`MAX_PER_VENDOR`), and vendor self-serve boost tiers.
- **Redesign Around:**
  1. **Event Ingestion Pipeline:** Track real clicks, dwell time, add-to-cart, verified purchases, post likes/comments/reposts/saves, and review helpfulness into time-decayed engagement counters.
  2. **Search Engine:** Dedicated search index (Meilisearch, Typesense, or MongoDB Atlas Search / PostgreSQL + pgvector) preserving genuine relevance scores (`BM25` + semantic embeddings) with faceted filters.
  3. **Multi-Entity Feeds:** Separate ranking pipelines for (a) Social Posts (recency + affinity/follows + velocity + media quality), (b) Popular/Trending Products (verified sales velocity + authentic review quality + social mentions), (c) Genuine Reviews (verified purchase + helpfulness + recency), and (d) Manufacturer Discovery.
  4. **Explicitly Labelled Sponsored / Merchandised Content:** Platform-controlled featured/promoted slots with strict `isSponsored: true` metadata and transparent UI disclosure badges.

---

## 12. Media & Storage Audit (Cloudinary & Multer)

- **Setup (`backend/utils/cloudinary.js`, `utils/uploadImages.js`):** Uses `cloudinary.v2` (90s timeout) with folders `products`, `avatars`, `banners`, `brands`, `messages`, `vendor-docs`, `resumes`, and site logo.
- **[CRITICAL] Public KYC Documents:** `vendorApplicationController.js:83-99` uploads `governmentId`, `utilityBill`, and `cacCertificate` as public Cloudinary URLs (`type: 'upload'`), never using `authenticated`/`private` delivery or short-lived signed URLs, and never deleting them on `adminDeleteApplication`.
- **[HIGH] Widespread Orphaned Assets (Cost Leak):** `cloudinary.uploader.destroy()` is only called in 4 controllers (`adminServiceController`, `siteSettingController`, `userController`, `vendorController`). Deleting or updating products, sales, brands, chat messages, or vendor applications leaves orphaned files on Cloudinary permanently.
- **[HIGH] Inconsistent Multer Validation & Missing Magic-Byte Checks:**
  - `routes/jobRoutes.js:18`, `saleRoutes.js:10`, `userRoutes.js:32`, and `siteSettingRoutes.js:9` have **no `fileFilter`** (accepting `.exe`, `.html`, `.js`, arbitrary MIME types), and the latter three have **no `fileSize` limit** (OOM DoS risk with `memoryStorage()`).
  - `routes/vendorRoutes.js:52-65` allows `application/pdf` on the shared uploader used for avatars and banners.
  - Zero magic-byte validation (`file-type` or `sharp().metadata()`). `sharp` is installed and imported in 2 files but never called.
  - `utils/uploadImages.js:41` passes arbitrary `http(s)://` URLs directly to `cloudinary.uploader.upload()` (remote URL ingestion / SSRF vector).
- **[MEDIUM] Zero Video Support:** No `resource_type: 'video'`, no video transcoding/HLS/adaptive bitrate, and `uploadImages.js` forces `format: "webp"` sequentially in a `for` loop.
- **Suitability for a Media-Heavy Social Platform: NOT READY.** Proxying multi-megabyte images/videos through Express `multer.memoryStorage()` will OOM Node.js under modest concurrency, and Cloudinary video bandwidth/transformations become very expensive at social scale. **Recommendation:** Move to **direct-to-storage signed uploads** (Cloudflare R2 / AWS S3 + Cloudflare Images / Imgix for images; **Mux** or **Cloudflare Stream** for short-form social video with HLS transcoding & thumbnails), with async moderation webhooks and lifecycle deletion jobs.

---

## 13. Performance & Scalability

### 13.1 Verified Bottlenecks
1. **In-Memory Full-Table Loads (`rankingEngine.js`):** Every homepage, category, and search request loads all active `Product` and `Sale` docs into RAM and runs an $O(N^2)$ lottery.
2. **Zero Active Query Caching:** `backend/utils/cacheService.js` (`node-cache`) has **0 imports**. Upstash Redis is only used for rate limiting and legacy cookie blacklisting.
3. **Missing Database Indexes:** Zero indexes on `Message`, `Conversation`, `VendorNotification`, `ProductBoost`, `FailedWebhook`, `Service`, `Job`; missing hot indexes on `Order` (`subOrders.vendorId`), `Sale` (`vendorId`, categories, `saleEnd`), `SubCategory`/`SubSubCategory` parent refs, and `VendorPayment`.
4. **Synchronous Babel Compilation on Every Email (`backend/utils/renderEmail.js:19-53`):** Calls `fs.readFileSync` + `babel.transformSync` + `new Function` synchronously on every outgoing email with no caching, blocking the Node.js event loop.
5. **Homepage SSR Waste + 12-Request Client Waterfall (`frontend/src/pages/index.js`):** SSRs 3 full-table endpoints on every hit, discards the data, and fires 12 client fetches. Zero ISR (`getStaticProps` + `revalidate`) across all 65 pages.
6. **Frontend Bundle Bloat:** Dual UI libraries (MUI + Radix/Tailwind), 3 icon libraries, non-tree-shakeable `lodash`, duplicate Google Font loading (`_document.js` `<link>` + `_app.js` `next/font`), and 16 raw `<img>` tags.
7. **Single-Instance Architecture:** In-memory `onlineUsers` Map (`server.js:440`), no `@socket.io/redis-adapter`, and 4 in-process `node-cron` jobs with no distributed locks prevent safe horizontal scaling (2+ replicas will duplicate payouts, reconciliation, and cron emails).
8. **N+1 Queries & Unbounded `.find()`:** Unbounded queries in `getAllUsers`, `getAllVendors` (+ N+1 `VendorPayment.findOne`), `getAllSales`, `getVendorOrders`, `getAdminBoosts`, `resolveParticipant` (3 queries/conversation), and `Message.find()`.

### 13.2 Hypothetical Capacity Scenarios *(Architectural Projections — Not Load-Test Results)*

| Scale (Total / Active Users) | Expected Behavior on Current Architecture | Primary Failure Points |
|---|---|---|
| **1,000 users** | **Mostly functional** (assuming critical security bugs are patched), though sluggish on homepage. | Homepage 12-request waterfall + discarded SSR adds latency; synchronous Babel email rendering causes brief event-loop stalls during checkout bursts; `orderNumber` race possible during flash sales. |
| **10,000 users** | **Noticeable degradation & intermittent timeouts.** | Full-table `Product` + `Sale` RAM loads in `rankingEngine.js` slow down under concurrent searches/homepage loads; unindexed `Message`, `Conversation`, `Sale`, and `Order.subOrders.vendorId` trigger full collection scans; `multer.memoryStorage()` spikes RAM during concurrent uploads; Upstash `apiLimiter` (100 req/15m per IP) starts throttling normal users behind shared campus NAT/Wi-Fi. |
| **100,000 users** | **System breakdown without major re-architecture.** | Single Node.js instance hits CPU/RAM ceiling from in-memory ranking ($O(N^2)$), uncached SSR, and file uploads — yet adding replicas breaks Socket.io presence and duplicates cron payouts/emails; unbounded arrays (`User.followingVendors`, `Vendor.followers`, `CustomerWallet.transactions`) degrade document updates and risk 16 MB BSON limits; Cloudinary bandwidth costs spike sharply. |
| **1,000,000 users** | **Completely unviable on current architecture.** | Requires horizontal stateless APIs, dedicated search & feed ranking infrastructure, distributed job queues (BullMQ/Kafka), read replicas / partitioned relational DB (PostgreSQL), CDN/ISR edge caching, direct-to-object-storage media + dedicated video streaming (Cloudflare Stream/Mux), and multi-region deployment. |

---

## 14. Deployment & Infrastructure

- **Missing Infrastructure-as-Code & CI/CD (`[HIGH]`):** No `vercel.json`, `railway.json`, `nixpacks.toml`, `Procfile`, `Dockerfile`, `docker-compose.yml`, or `.github/workflows/` exist in the repository. Deployments appear to be configured manually in Vercel/Railway dashboards (could not be inspected directly).
- **Inconsistent Proxy / Container Defaults (`[MEDIUM]`):** Both `frontend/next.config.mjs:7` and `frontend-admin/next.config.mjs:6` set `output: "standalone"`, yet `frontend-admin` defaults `NEXT_PUBLIC_API_URL` to `http://backend:8000` (Docker Compose service name) while `frontend` defaults to `http://localhost:8000`.
- **Malformed `.gitignore` (`[MEDIUM]`):** Root `.gitignore` line 1 contains `cat > .gitignore <<'EOF'` and line 21 contains `EOF` (copy-pasted shell command). `.env` files are currently untracked, which is good, though `.gitignore` should be fixed immediately.
- **Process Stability & Graceful Shutdown (`[HIGH]`):** `backend/server.js:4-9, 613-617` catches `uncaughtException` and `unhandledRejection` but **comments out `process.exit(1)`**, leaving a corrupted Node process alive. No `SIGTERM`/`SIGINT` handlers exist to drain HTTP connections, close MongoDB, or stop cron jobs cleanly during Railway redeploys.
- **Health Checks, Logging, Monitoring & Backups (`[MEDIUM]`):**
  - `GET /` (`server.js:234`) returns `200 'API is running.'` without checking MongoDB or Upstash connectivity.
  - Logging is `morgan('dev')` + scattered `console.log`/`console.error` — no structured JSON logging (Pino/Winston), no Sentry/OpenTelemetry APM, no uptime/error alerting.
  - Database backups depend entirely on MongoDB Atlas tier settings (unverifiable from repo); no backup scripts or disaster recovery docs exist.
  - `backend/config/db.js` specifies no Mongoose pool sizes or timeouts and forces a Windows DNS override (`8.8.8.8`, `1.1.1.1`).
- **Environment Variable Sprawl (Names Only — No Secret Values):**
  - **`backend/` (38 referenced vars):** `ADMIN_EMAIL`, `ADMIN_FRONTEND_URL`, `ANTHROPIC_API_KEY`, `ARCJET_KEY`, `ASSISTANT_API_TOKEN`, `BACKEND_URL`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET`, `CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_CLOUD_NAME`, `DATABASE_URL`, `DB_URI`, `EMAIL_LOGO_URL`, `FRONTEND_ADMIN_URL`, `FRONTEND_URL`, `JWT_SECRET`, `MONGO_URI`, `MONGODB_URI`, `NEXT_PUBLIC_FRONTEND_ADMIN_URL`, `NODE_ENV`, `PAYSTACK_INIT_URL`, `PAYSTACK_PUBLIC_KEY`, `PAYSTACK_SECRET_KEY`, `PAYSTACK_VERIFY_URL`, `PORT`, `RATE_LIMIT_MAX`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `SEED_CONFIRM`, `SMTP_HOST`, `SMTP_PASS`, `SMTP_USER`, `SUPERADMIN_EMAIL`, `SUPPORT_EMAIL`, `UPSTASH_REDIS_REST_TOKEN`, `UPSTASH_REDIS_REST_URL`. *(Multiple aliases exist for identical concepts, e.g. 4 DB URI names and 3 admin URL names.)*
  - **`frontend/` (10 code-referenced + 6 Clerk vars):** `ADMIN_EMAIL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`, `NEXT_PUBLIC_SERVER_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `SMTP_EMAIL`, `SMTP_PASSWORD`, plus `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL`, `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL`.
  - **`frontend-admin/` (2 code-referenced + 6 Clerk vars):** `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SERVER_URL`, plus the 6 Clerk vars above.

---

## 15. Data, Code Ownership & Licensing

*(Note: This section identifies factual provenance and compliance flags for qualified legal review — it does not constitute legal advice.)*

- **Git Provenance:** Remote `origin https://github.com/Maxir123/AbuadSupply`, 267 commits (`265 maxir123`, `2 Maxir123`). Nearly all recent commits use single-word placeholder messages (`cv` / `CV`) with no release tags or changelog discipline.
- **[HIGH — Flag for Legal Review] Missing `LICENSE` & Third-Party Author Attribution:**
  - No `LICENSE` file exists anywhere in the repository, and source files contain no copyright headers.
  - `backend/package.json:4,12,13` explicitly states `"description": "multimart marketplace"`, `"author": "Aidarous Jibril"`, `"license": "ISC"`. This strongly indicates the backend (and potentially parts of the storefront) was derived from a third-party starter/template ("multimart marketplace"). **Flag for legal review:** verify the original source/license of the starter code and whether commercial re-licensing or IP transfer is permitted.
- **Third-Party Code & External Assets:**
  - **shadcn/ui** components (`components/ui/*`, MIT licensed) and `create-next-app` READMEs.
  - **Icons8** (`img.icons8.com`) category icons referenced in `backend/scripts/seedCategories.js` — Icons8 free hotlinks generally require attribution; **flag for license review** before commercial/international launch.
  - Open-source npm dependencies (mostly MIT/Apache-2.0/ISC; verify full SBOM before enterprise/investment due diligence).
- **[HIGH — Flag for Legal / Data Privacy Review] Non-Transferable Personal & Financial Data:**
  - **Student PII & Identity Documents:** Existing MongoDB/Cloudinary records may contain student emails, phone numbers, campus addresses, matriculation numbers, government IDs, selfies, and resumes. Under **Nigeria's NDPA / NDPR** (and GDPR/CCPA for international expansion), personal customer data and KYC documents **cannot** be treated as freely transferable business assets without lawful basis, user notice/consent, data minimization, and retention/deletion policies.
  - **Payment & Banking Records:** Paystack transaction histories, vendor bank accounts, `recipientCode`s, and customer `paystackAuthorization` tokens are regulated financial/merchant records tied to the existing Paystack merchant entity and must be ring-fenced or migrated through formal merchant/compliance procedures.

---

## 16. Final Recommendations

### A. Executive Summary (Plain English)
AbuadSupply is a **feature-rich prototype of a campus multi-vendor marketplace** that has grown rapidly through ad-hoc patches rather than disciplined engineering. While many user-facing screens work and it integrates modern services (Next.js, Clerk, Paystack, Cloudinary, Resend, Upstash, Arcjet), the codebase is currently **unsafe for production** due to severe financial and security flaws (unauthenticated payment initialization, unverified payment amounts, unauthenticated debug routes that mutate wallets/orders, public write access to categories/brands/chat, widespread IDORs, stored XSS, and unprotected admin pages).

More importantly, **AbuadSupply's core architecture is built around a multi-vendor campus marketplace** (vendor applications, vendor dashboards, vendor wallets, sub-orders, escrow, vendor subscriptions, and vendor boosts). Almost **none** of the features required for your proposed **global centralized social-commerce platform** (social profiles, follow graph, posts, feeds, likes, comments, reposts, video media, public manufacturer discovery, or private supplier/procurement management) exist today.

### B. Technical Health Score (1–10)

| Area | Score | Justification |
|---|---|---|
| **Security & Auth** | **2 / 10** | Unauthenticated debug mutation routes, public CRUD on categories/brands/chat, widespread IDORs, 4 stored XSS sinks, zero server-side admin auth, wildcard `.vercel.app` CORS, middleware ordering bug disabling NoSQL & blacklist checks, hardcoded credentials in tracked scripts. |
| **Payments & Financial Integrity** | **2 / 10** | Unauthenticated `amount`/`orderId` Paystack init, missing amount/currency verification, free wallet-credit replay, negative `shippingCost` / client `isPaid` tampering, broken webhook raw-body HMAC, double escrow release, paid order deletion bug. |
| **Database Architecture** | **4 / 10** | 48 models with 7 completely dead models, severe duplication (`Product`/`Sale`, `User`/`Vendor`/`Admin`, `Notification`/`VendorNotification`), missing critical indexes (`Message`, `Conversation`, `Sale`, `ProductBoost`), unbounded arrays, password hashes exposed by default, `orderNumber` race condition. |
| **Backend API & Ranking** | **4 / 10** | Functional CRUD coverage, but broken error-handler precedence (everything returns 500), broken endpoints (`/official`, `DELETE /brands/:id`, `GET /orders/:orderId`), dead ranking signals, plan-slug mismatches, search discarding `textScore`, full-table RAM loads. |
| **Frontend (Storefront & Admin)** | **5 / 10** | Decent visual UI with shadcn/Radix and responsive patterns, but split Next 14/15 + React 18/19, dual UI kits (MUI + Radix), dual auth (Clerk + NextAuth), 41 duplicated files across apps, 12-request homepage waterfall, stored XSS, and broken admin guards/inbox. |
| **Media & Storage** | **3 / 10** | Cloudinary works for basic images, but public KYC docs without signed URLs, widespread orphaned assets, unfiltered Multer routes, zero magic-byte checks, zero video support, and Express memory proxying won't scale to social media. |
| **DevOps, Testing & Hygiene** | **2 / 10** | Zero automated tests, zero CI/CD or IaC configs, ~100+ ad-hoc scripts & backup dumps tracked in Git, malformed `.gitignore`, no graceful shutdown, no structured logging/APM, single-instance cron/socket lock-in. |
| **Social-Commerce Readiness** | **2 / 10** | Core multi-vendor model conflicts with centralized seller model; 0% of social publishing/graph/feed/manufacturer/procurement features exist. |
| **Overall Technical Health** | **3.0 / 10** | Viable as a visual/domain reference, **not** safe as a production or long-term scaling base without major remediation or a clean rebuild. |

### C. Critical Problems (Ordered by Priority)
1. **[P0 — Immediate] Unauthenticated Debug Mutation Routes (`backend/server.js:241-410`):** Anyone can call `GET /api/debug-order-update` and `GET /api/fix-wallet` to mutate orders and credit wallets.
2. **[P0 — Immediate] Financial Exploits in Paystack, Orders & Customer Wallet (`paystackController.js`, `orderController.js`, `customerWalletController.js`):** ₦1 order payment, free wallet-credit replay, negative `shippingCost`, client-controlled `isPaid`, broken webhook HMAC, missing idempotency, and paid-order deletion.
3. **[P0 — Immediate] Unauthenticated Public Write/Read Endpoints & IDORs:** Public `POST/PUT/DELETE` on categories/subcategories/sub-subcategories/brands; completely unauthenticated `/api/conversations/*` & `/api/messages/*`; unauthenticated `/api/users/get-user-info/:id` PII dump; public vendor bank info leak; vendor bank/product/coupon/avatar IDORs; Socket.IO room hijack.
4. **[P0 — Immediate] Stored XSS & Exposed Admin Routes:** 4 unsanitized `dangerouslySetInnerHTML` sinks in `frontend/`; zero server-side auth in `frontend-admin/middleware.js` + 6 unguarded admin pages + public `/auth/register`.
5. **[P1 — Urgent] Broken Security Middleware & Account Takeover:** `checkTokenBlacklist` & `preventNoSQLInjection` mounted before cookie/body parsers; unverified Clerk email auto-linking; `*.vercel.app` CORS wildcard with credentials; hardcoded credentials in tracked scripts; public KYC IDs on Cloudinary.
6. **[P1 — Urgent] Architectural & Data-Integrity Blockers:** Password hashes returned by default (`select: false` missing); `errorMiddleware.js:45` operator precedence bug; `payoutService.js` `AuditLog` `CastError`; `subscriptionMiddleware.js` hardcoded bypass; hourly cron email spam & weekly duplicate withdrawals; full-table RAM loads in `rankingEngine.js`; zero tests.

### D. Reusability Report (What to Retain)
- **Design System Primitives:** `components/ui/*` (26 shadcn/Radix components), Tailwind design tokens, `ErrorBoundary.js`, `ReportModal.js`, `Breadcrumbs.js`.
- **Selected Domain Logic & Patterns (After Refactoring):** 3-level category taxonomy concepts, `Review` schema design (with `ReviewVote` extraction), `Report` & `Dispute` workflows, `Loyalty` & `Referral` concepts (after fixing `Referral` unique index & unbounded arrays), Clerk auth integration pattern (upgraded to `@clerk/express`), Resend + React Email templates (with template caching), Paystack integration concepts (rebuilt with strict server-side verification).
- **Admin UI Patterns:** `ManageAdmins`, `PlatformBankingInfo`, `CategoryManagement`, `AllOrdersTable`, `AllReviewsTable`, `AllReportsTable` (rebuilt cleanly in TypeScript without `adminSlice.js`).

### E. Removal Report (Features That No Longer Fit)
- **Entire Multi-Vendor Subsystem:** `pages/vendor/*` (25 pages), `components/vendor/*` (23 components), `Vendor`, `VendorApplication`, `VendorPayment`, `VendorNotification`, `Wallet`, `WalletTransaction`, `WithdrawalRequest`, `subOrders`, escrow & commission services, `payoutJobs.js`, vendor payout UIs.
- **Vendor Subscriptions & Boosts:** `SubscriptionPlan`, `VendorSubscription`, `SubscriptionHistory`, `SubscriptionPayment`, `ProductBoost`, `Ad`, `subscriptionCron.js`, `subscriptionMiddleware.js`, `pages/subscriptions.js`, `pages/admin/boosts.js`.
- **Services Marketplace & Campus Job Board:** `Service`, `Job`, `JobApplication` models, routes, and frontend/admin pages (explicitly excluded by future business direction).
- **Legacy & Dead Code:** `next-auth`, legacy password/JWT auth, parallel `Sale` collection, 7 dead models, 4 unmounted route files, MUI library, ~100+ root/backend/frontend ad-hoc scripts, `scratch/` dumps, backup files, and all 6 debug routes in `server.js`.

### F. Missing Functionality (Must Be Built for Social-Commerce)
1. **Social Identity & Public Profiles:** `@handle`, bio, cover image, verified badges, `/u/[handle]` profile pages.
2. **Social Graph & Publishing:** `Follow` graph (User↔User & User↔Manufacturer), `Post` composer (multi-image + short-form video + product tagging), `Comment` (threaded), `Like`/`Reaction`, `Repost`/`Share`.
3. **Social & Discovery Feeds:** Following feed, For You / Trending feed, trending discussions, real event-driven product & post ranking, dedicated search engine (Meilisearch/Typesense/pgvector).
4. **Public Manufacturer Discovery:** `Manufacturer` profiles, origin/certifications/brand story pages, linked catalog.
5. **Private Supplier & Procurement System (Admin-Only):** Supplier directory, sourcing records (unit cost, MOQ, lead time), Purchase Orders, landed cost/margin tracking — strictly isolated from public APIs.
6. **Centralized Inventory & Fulfillment:** SKU/variant warehouse inventory ledger, atomic stock reservations, reorder alerts, multi-currency international shipping/tax.
7. **Media Pipeline for Social Scale:** Direct-to-R2/S3 signed uploads + Mux/Cloudflare Stream video transcoding (HLS) + automated content moderation.
8. **Trust, Safety & Observability:** Social content moderation queue (posts/comments/videos/users), strike/ban system, immutable admin Audit Log UI, granular RBAC, automated test suite, CI/CD, structured logging & APM.

### G. Recommended Architecture (For the New Platform)
- **Monorepo (Turborepo + pnpm, 100% TypeScript):**
  - `apps/web`: Next.js 15+ (**App Router**), React 19, Tailwind + shadcn/ui, TanStack Query, Clerk Auth (storefront + social feed + profiles).
  - `apps/admin`: Next.js 15+ (App Router), Clerk RBAC enforced in **server middleware**, centralized catalog, inventory, private procurement, orders, moderation queue, audit logs.
  - `apps/api`: Modular TypeScript API (NestJS, Fastify, or clean Express + Zod) — stateless, horizontally scalable, OpenAPI-documented, strict DTO validation.
  - `packages/ui`, `packages/db`, `packages/shared`: Shared shadcn components, database schema/types, Zod validators (eliminating the 41-file duplication).
- **Data & Infrastructure:**
  - **PostgreSQL** (Prisma or Drizzle) as the ACID source of truth for users, social graph, posts, centralized catalog, inventory ledger, private procurement, orders, and payments.
  - **Upstash Redis** for feed/catalog caching, distributed rate limiting, idempotency locks, and Socket.io Redis adapter.
  - **Search Engine** (Typesense or Meilisearch) for typo-tolerant, relevance-scored product/post/manufacturer search.
  - **Background Jobs:** BullMQ (Redis-backed) or Trigger.dev/Inngest for email rendering, media cleanup, reconciliation, notifications, and feed fan-out.
  - **Media:** Cloudflare R2 / AWS S3 (direct presigned uploads) + Cloudflare Images + **Mux / Cloudflare Stream** for social video.
  - **Payments:** Server-authoritative payment abstraction supporting **Stripe** (global multi-currency) + **Paystack** (Nigeria/Africa), with strict raw-body HMAC webhooks and idempotency tables.
  - **Observability & Quality:** Pino structured logging, Sentry error tracking, GitHub Actions CI (typecheck + lint + Vitest/Playwright tests).

### H. Migration Strategy Comparison

| Option | Cost / Effort | Risk | Trade-Offs | Recommendation |
|---|---|---|---|---|
| **1. Adapt Existing Application In-Place** | Medium initially, **Very High long-term** | **CRITICAL** | You inherit 48 tangled multi-vendor models, JS (no TS), Pages Router, dual auth, dual UI kits, critical financial/security debt, and IP/licensing uncertainty (`Aidarous Jibril` attribution). Removing multi-vendor coupling while bolting on a social graph creates fragile spaghetti code. | **Do NOT choose.** |
| **2. Rebuild Selected Modules Inside Existing Repo** | High | **HIGH** | Still stuck with JS, Pages Router, MongoDB multi-vendor schema baggage, and mixed conventions. Partial rewrites often stall halfway (as seen already with Clerk+NextAuth and Radix+MUI coexisting in this repo). | **Do NOT choose.** |
| **3. Create a New Clean Monorepo & Selectively Reuse Proven Assets** | Moderate–High upfront, **Lowest total cost over 12–24 months** | **LOW** | Clean TypeScript + App Router + PostgreSQL foundation designed for centralized social-commerce from day 1; cherry-pick clean UI primitives (`components/ui/*`), domain rules, email templates, and Paystack/Clerk lessons learned; clean IP provenance. | **STRONGLY RECOMMENDED.** |
| **4. Complete Rebuild From Scratch (Reusing Nothing)** | Highest | **MEDIUM** | Cleanest technically, but wastes time re-implementing basic shadcn UI primitives, Nigerian/Paystack operational learnings, and category taxonomy already validated in AbuadSupply. | Viable fallback if legal review flags any licensing issue with existing assets. |

### I. Development Roadmap (11 Phases — Based on Option 3)
1. **Phase 1 — Foundation:** Turborepo + TypeScript monorepo (`apps/web`, `apps/admin`, `apps/api`, `packages/ui`, `packages/db`), PostgreSQL + Drizzle/Prisma, Upstash Redis, Zod validation, Pino + Sentry, GitHub Actions CI + Vitest/Playwright, IaC configs.
2. **Phase 2 — Authentication & User Profiles:** Clerk integration (`@clerk/nextjs` + `@clerk/express`) with verified webhooks, unified `users` table, `@handle`, bio, cover image, public `/u/[handle]` pages, server-side admin RBAC middleware.
3. **Phase 3 — Social Publishing:** Direct-to-R2/S3 presigned image uploads + Mux/Cloudflare Stream video pipeline, `Post` CRUD, multi-media composer, product tagging (`post_product_tags`), post detail pages.
4. **Phase 4 — Social Interactions:** `Follow` edge table + atomic counters, `Like`/`Reaction`, threaded `Comment`, `Repost`/`Share`, Following & For You feeds with cursor pagination.
5. **Phase 5 — Centralized Product Catalogue & Inventory:** Unified `products` + `product_variants` + `categories` + `promotions`, warehouse `inventory_levels` & append-only `inventory_ledger`, private `suppliers` & `purchase_orders` in Admin.
6. **Phase 6 — Reviews & Discovery:** Verified-purchase `Review` system (photo + video), `ReviewVote`, Typesense/Meilisearch search index, event-driven trending/popular product & post discovery (with explicit `Sponsored` disclosure labels).
7. **Phase 7 — Cart & Checkout:** Server-persisted cart, server-authoritative checkout pricing/shipping/tax, Stripe (global) + Paystack (Africa) payment adapters, raw-body HMAC webhooks, atomic stock reservation & idempotency.
8. **Phase 8 — Manufacturer Discovery:** Public `Manufacturer` profiles (`/manufacturers/[slug]`), certifications/origin/catalog links, strict data-boundary separation from private supplier costs/contacts.
9. **Phase 9 — Notifications:** Unified `Notification` model with social grouping, Socket.io + Redis adapter for live updates, cached React Email via Resend + background job queue, Web/Mobile Push (`DeviceToken`).
10. **Phase 10 — Moderation & Administration:** Social moderation queue (posts/comments/videos/reviews/users), automated media/text moderation hooks, strike/ban ledger, immutable Admin Audit Log viewer, granular admin roles.
11. **Phase 11 — Performance & Internationalisation:** Multi-currency & localized pricing, i18n routing, Next.js ISR/CDN edge caching, DB read replicas, load testing (k6/Artillery), NDPA/GDPR compliance hardening.

### J. Final Verdict (Blunt Assessment)

- **Is AbuadSupply a good technical foundation for the new business?**  
  **No.** It is a functional prototype of a *different* business (a campus multi-vendor marketplace) carrying severe, immediately exploitable financial and security vulnerabilities, zero automated tests, no TypeScript, and zero social-commerce infrastructure. Trying to bend it into a global social-commerce platform will cost more time and create more risk than building on a clean TypeScript monorepo.
- **What percentage of the existing implementation is realistically reusable?**  
  **Estimated ~15%–25% of code/assets** *(Medium confidence; assumption: counting usable UI primitives, shared utility logic, email layouts, and domain patterns, while excluding ~100+ ad-hoc scripts, 7 dead models, the entire vendor portal/subscription/boost/payout stack, MUI components, and the unsafe payment/ranking layers).* By functional capability for the target social-commerce platform, only **~20%–30%** of required capabilities exist in even a modifiable form.
- **What should absolutely NOT be reused?**  
  1. `backend/controllers/paystackController.js`, `orderController.js`, `customerWalletController.js`, and `payoutService.js` (systemic financial & race-condition flaws).
  2. `backend/services/rankingEngine.js` (vendor-subscription coupling, dead signals, broken search, in-memory full-table loads).
  3. `backend/server.js` middleware/CORS/Socket.IO/debug-route setup and `backend/middleware/errorMiddleware.js`.
  4. `frontend-admin/redux/adminSlice.js` (2,083-line monolith) and `frontend/src/pages/index.js` (12-request waterfall).
  5. All vendor onboarding/wallet/subscription/boost/services/jobs modules, MUI components, NextAuth, and the ~100+ ad-hoc scripts.
- **What is the biggest technical risk?**  
  Two co-equal risks: (1) **If AbuadSupply is currently live in production**, an attacker can immediately drain funds, forge ₦1 paid orders, mutate wallets via `GET /api/debug-order-update`, or hijack vendor payouts and user PII; (2) **Strategically**, attempting an in-place pivot on an untyped, untested, multi-vendor MongoDB monolith will lock the new global social-commerce product into severe scalability ceilings (in-memory feeds, unbounded arrays, single-instance sockets/crons, Express-proxied media) and potential IP/licensing ambiguity.
- **What should be done first?**  
  1. **If AbuadSupply is live right now (Day 1 Emergency Triage):** Immediately delete the 6 debug routes in `backend/server.js:241-410`, lock down unauthenticated category/brand/chat/paystack/user routes, enforce server-side payment amount/order verification, fix `server.js` middleware ordering & CORS wildcard, sanitize the 4 XSS sinks, and rotate any credentials found in tracked scripts.
  2. **Before starting the new platform (Week 1):** Conduct a brief legal/IP check on the `Aidarous Jibril / multimart marketplace` provenance and NDPA/NDPR data separation, then initialize a **new clean TypeScript monorepo** (Option 3) and selectively port only the clean UI primitives and validated domain concepts.
