import React from 'react';
import Head from 'next/head';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

const TermsOfService = () => {
  const lastUpdated = 'September 16, 2026';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Head>
        <title>Terms of Service | Abuad Supply</title>
        <meta
          name="description"
          content="Read the Terms of Service governing the use of Abuad Supply, including buyer purchases, vendor selling, payments, delivery, refunds, disputes, subscriptions and marketplace rules."
        />
      </Head>

      <Header />

      <main className="flex-grow">
        {/* Hero */}
        <section className="bg-slate-950 text-white">
          <div className="container mx-auto px-4 py-12 md:py-20">
            <div className="max-w-4xl mx-auto">
              <div className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 border border-white/10 text-xs font-semibold text-slate-300 mb-4">
                Legal
              </div>

              <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">
                Terms of Service
              </h1>

              <p className="text-sm md:text-base text-slate-300 mt-4 max-w-3xl leading-relaxed">
                These Terms govern your access to and use of Abuad Supply,
                including shopping, selling, payments, deliveries, vendor
                accounts, subscriptions, promotions and other marketplace
                services.
              </p>

              <p className="text-xs text-slate-400 mt-5">
                Last Updated: {lastUpdated}
              </p>
            </div>
          </div>
        </section>

        <div className="container mx-auto px-4 py-10 md:py-16">
          <article className="max-w-4xl mx-auto bg-white rounded-3xl shadow-sm border border-slate-200 p-6 sm:p-8 md:p-12">

            {/* Important notice */}
            <div className="mb-10 rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <h2 className="text-sm md:text-base font-bold text-amber-900">
                Important notice
              </h2>

              <p className="mt-2 text-xs sm:text-sm text-amber-800 leading-relaxed">
                Please read these Terms carefully before using Abuad Supply.
                By accessing the Platform, creating an account, placing an
                order, registering as a vendor, listing a product, making a
                payment or otherwise using our services, you agree to these
                Terms and any policies incorporated into them.
              </p>

              <p className="mt-2 text-xs sm:text-sm text-amber-800 leading-relaxed">
                These Terms are intended to describe how the marketplace works
                and what is expected from customers and vendors. They do not
                replace rights or obligations that cannot lawfully be excluded
                under applicable law.
              </p>
            </div>

            <div className="space-y-12 text-slate-700 leading-relaxed">

              {/* 1 */}
              <section>
                <SectionTitle number="1" title="About Abuad Supply" />

                <p>
                  Abuad Supply is an online marketplace that enables customers
                  to discover and purchase products and services offered by
                  approved third-party vendors.
                </p>

                <p className="mt-4">
                  The Platform may provide marketplace technology and services
                  including product discovery, search, customer accounts,
                  checkout, payment processing, order management, delivery
                  coordination, customer support, vendor tools, promotions,
                  reviews and other related features.
                </p>

                <p className="mt-4">
                  Unless Abuad Supply expressly states otherwise for a
                  particular transaction, Abuad Supply is a marketplace
                  operator and not the manufacturer, owner or direct seller of
                  every third-party product listed on the Platform.
                </p>
              </section>

              {/* 2 */}
              <section>
                <SectionTitle number="2" title="Acceptance of These Terms" />

                <p>
                  By using Abuad Supply, you confirm that you have read,
                  understood and agree to be bound by these Terms, together
                  with applicable policies, product-specific terms and other
                  rules displayed on the Platform.
                </p>

                <p className="mt-4">
                  If you do not agree with these Terms, you should not use the
                  Platform or its services.
                </p>

                <p className="mt-4">
                  Where a particular transaction has additional terms, those
                  terms may apply to that transaction in addition to these
                  Terms.
                </p>
              </section>

              {/* 3 */}
              <section>
                <SectionTitle number="3" title="Eligibility and User Accounts" />

                <p>
                  You must provide accurate information when creating or using
                  an Abuad Supply account.
                </p>

                <ul className="list-disc pl-6 mt-4 space-y-2">
                  <li>Do not create an account using false information.</li>
                  <li>Do not impersonate another person or business.</li>
                  <li>
                    Keep your contact and account information reasonably
                    accurate and current.
                  </li>
                  <li>
                    Do not allow another person to use your account in a way
                    that violates these Terms.
                  </li>
                  <li>
                    Notify Abuad Supply if you believe your account has been
                    accessed without authorization.
                  </li>
                </ul>

                <p className="mt-4">
                  Abuad Supply may require additional information or verification
                  where reasonably necessary for account security, fraud
                  prevention, vendor approval, payment processing, delivery,
                  dispute resolution or legal compliance.
                </p>
              </section>

              {/* 4 */}
              <section>
                <SectionTitle number="4" title="Customer Accounts and Responsibilities" />

                <p>
                  Customers are responsible for the information they provide
                  when ordering, including applicable phone numbers, delivery
                  information and other details required to fulfil an order.
                </p>

                <ul className="list-disc pl-6 mt-4 space-y-2">
                  <li>
                    Provide accurate delivery information.
                  </li>
                  <li>
                    Review your cart and checkout information before payment.
                  </li>
                  <li>
                    Use supported payment methods only.
                  </li>
                  <li>
                    Be reasonably available to receive or collect orders where
                    required.
                  </li>
                  <li>
                    Report genuine order problems promptly.
                  </li>
                  <li>
                    Do not abuse refunds, promotions, coupons, rewards or
                    customer-protection processes.
                  </li>
                </ul>
              </section>

              {/* 5 */}
              <section>
                <SectionTitle number="5" title="Vendor Accounts and Approval" />

                <p>
                  Vendors must complete the applicable vendor registration,
                  verification and approval process before receiving access to
                  the selling functionality applicable to their account.
                </p>

                <p className="mt-4">
                  Abuad Supply may support different vendor categories,
                  including student vendors and external/business vendors.
                  Different categories may have different information,
                  documentation, fees or verification requirements.
                </p>

                <p className="mt-4">
                  Completing an application does not automatically guarantee
                  approval. Abuad Supply may approve, reject, request additional
                  information about, suspend or review an application or vendor
                  account according to the applicable marketplace rules.
                </p>
              </section>

              {/* 6 */}
              <section>
                <SectionTitle number="6" title="Vendor Information and Verification" />

                <p>
                  Vendors must provide truthful and complete information during
                  registration and while using the Platform.
                </p>

                <ul className="list-disc pl-6 mt-4 space-y-2">
                  <li>
                    Vendor identity and contact information must be accurate.
                  </li>
                  <li>
                    School or student information must be genuine where
                    applicable.
                  </li>
                  <li>
                    Business information and documents must be genuine where
                    required.
                  </li>
                  <li>
                    Vendors must not submit altered, stolen or fraudulent
                    verification documents.
                  </li>
                  <li>
                    Vendors must promptly update information that becomes
                    inaccurate.
                  </li>
                </ul>
              </section>

              {/* 7 */}
              <section>
              <SectionTitle number="7" title="Vendor Registration & Subscription" />

              <p>
                Registering to become a vendor on Abuad Supply is free. You do not need
                to pay a registration fee to create a vendor account or submit your
                vendor application.
              </p>

              <p className="mt-4">
                Abuad Supply may offer optional paid subscription plans or other paid
                vendor services. These are separate from vendor registration and are not
                required simply to register as a vendor. Where applicable, the available
                subscription plans, prices and benefits will be clearly shown before
                payment.
              </p>

              <p className="mt-4">
                Vendor approval is not guaranteed by registration or by purchasing an
                optional subscription. Vendors must still meet the applicable Abuad
                Supply requirements and may be subject to verification or approval.
              </p>

              <p className="mt-4">
                Subscription plans, vendor services, commissions and other applicable
                charges may be updated as Abuad Supply&apos;s marketplace programs evolve.
                Any applicable price will be displayed before you are asked to make a
                payment.
              </p>
            </section>

              {/* 8 */}
              <section>
                <SectionTitle number="8" title="Vendor Subscriptions" />

                <p>
                  Vendor subscriptions on Abuad Supply are optional. Vendors may register
                  without purchasing a subscription, and registration does not require a
                  subscription payment.
                </p>

                <p className="mt-4">
                  Abuad Supply may offer optional subscription plans that provide additional
                  features, benefits or marketplace services. Subscription plans may differ
                  in price, duration, listing capacity, analytics, visibility, support and
                  other features.
                </p>

                <p className="mt-4">
                  The subscription price, duration and features applicable to a plan are
                  those displayed in the relevant subscription or vendor dashboard
                  experience before payment is made.
                </p>

                <p className="mt-4">
                  If a vendor chooses to purchase a subscription and it expires, fails or is
                  otherwise deactivated, access to subscription-specific features or
                  benefits may be restricted. Vendor registration and account access are not
                  automatically converted into a paid subscription.
                </p>

                <p className="mt-4">
                  Purchasing a subscription does not guarantee sales, customer demand,
                  visibility, revenue or any particular business result.
                </p>
              </section>

              {/* 9 */}
              <section>
                <SectionTitle number="9" title="Marketplace Commission and Charges" />

                <p>
                  Abuad Supply may deduct a marketplace commission from eligible
                  vendor sales.
                </p>

                <p className="mt-4">
                  Commission is separate from vendor registration fees and
                  subscription charges.
                </p>

                <p className="mt-4">
                  The applicable commission rate or amount may depend on the
                  product, category, vendor plan, promotion, transaction type
                  or other marketplace conditions. The applicable amount should
                  be displayed in the relevant vendor dashboard, order
                  breakdown, checkout or vendor terms.
                </p>

                <p className="mt-4">
                  Additional permitted deductions may include refunds,
                  adjustments, chargebacks, payment-related charges or other
                  applicable amounts.
                </p>
              </section>

              {/* 10 */}
              <section>
                <SectionTitle number="10" title="Product Listings" />

                <p>
                  Vendors are responsible for ensuring that their listings are
                  accurate, complete and not misleading.
                </p>

                <ul className="list-disc pl-6 mt-4 space-y-2">
                  <li>Product titles must accurately describe the item.</li>
                  <li>
                    Product descriptions must not contain materially false
                    claims.
                  </li>
                  <li>
                    Images should reasonably represent the product being sold.
                  </li>
                  <li>
                    Prices must be accurate and updated when they change.
                  </li>
                  <li>
                    Variants, sizes, colours and quantities must be correctly
                    represented where supported.
                  </li>
                  <li>
                    Inventory must be kept reasonably accurate.
                  </li>
                  <li>
                    Vendors must disclose relevant product condition or
                    limitations.
                  </li>
                </ul>
              </section>

              {/* 11 */}
              <section>
                <SectionTitle number="11" title="Product Availability and Inventory" />

                <p>
                  Vendors should not accept orders for products that they are
                  unable or unwilling to fulfil.
                </p>

                <p className="mt-4">
                  Repeated cancellations caused by inaccurate inventory,
                  unavailable products or failure to maintain listings may
                  result in warnings, restrictions or other marketplace action.
                </p>
              </section>

              {/* 12 */}
              <section>
                <SectionTitle number="12" title="Prohibited and Restricted Products" />

                <p>
                  Vendors must not list products or services that are unlawful,
                  prohibited by Abuad Supply&apos;s marketplace rules, counterfeit,
                  stolen, fraudulent or otherwise unsuitable for the Platform.
                </p>

                <p className="mt-4">
                  Abuad Supply may remove or restrict listings that it reasonably
                  believes violate applicable law, marketplace rules or
                  customer-safety requirements.
                </p>

                <p className="mt-4">
                  Vendors are responsible for ensuring that they have the
                  necessary rights, permissions, licences and authority to sell
                  the products or services they list.
                </p>
              </section>

              {/* 13 */}
              <section>
                <SectionTitle number="13" title="Orders and Order Acceptance" />

                <p>
                  A customer submitting an order does not necessarily mean that
                  the order has been fully accepted by a vendor until the order
                  enters the applicable processing workflow.
                </p>

                <p className="mt-4">
                  Abuad Supply may cancel, reject or restrict an order where
                  reasonably necessary because of suspected fraud, payment
                  problems, inventory issues, pricing errors, system errors,
                  unavailable products or other legitimate operational reasons.
                </p>
              </section>

              {/* 14 */}
              <section>
                <SectionTitle number="14" title="Pricing and Pricing Errors" />

                <p>
                  Vendors are responsible for setting accurate product prices.
                  Abuad Supply may provide tools for displaying and calculating
                  prices, discounts, delivery charges and order totals.
                </p>

                <p className="mt-4">
                  If a material pricing or system error occurs, Abuad Supply may
                  take reasonable steps to correct the error, including
                  cancelling an affected order and providing any refund
                  required by the circumstances or applicable law.
                </p>
              </section>

              {/* 15 */}
              <section>
                <SectionTitle number="15" title="Payments" />

                <p>
                  Customers must use the payment methods presented as available
                  during checkout.
                </p>

                <p className="mt-4">
                  Abuad Supply may use third-party payment providers, including
                  Paystack, to facilitate eligible payments.
                </p>

                <p className="mt-4">
                  Abuad Supply does not ask customers to bypass the official
                  checkout process by sending money directly to a vendor&apos;s
                  personal account where such payment is not expressly
                  supported.
                </p>

                <p className="mt-4">
                  Customers should retain relevant payment references or
                  transaction information in case support is required.
                </p>
              </section>

              {/* 16 */}
              <section>
                <SectionTitle number="16" title="Cash on Delivery" />

                <p>
                  Cash on delivery may be offered for eligible orders,
                  locations, vendors or products where Abuad Supply enables
                  that option.
                </p>

                <p className="mt-4">
                  Cash on delivery availability is not guaranteed for every
                  order and may be disabled or restricted where operational,
                  fraud-prevention or other legitimate considerations require it.
                </p>
              </section>

              {/* 17 */}
              <section>
                <SectionTitle number="17" title="Vendor Wallet and Settlement" />

                <p>
                  Abuad Supply may provide vendors with wallet or account
                  balances that distinguish between revenue, pending funds and
                  available funds.
                </p>

                <p className="mt-4">
                  Pending funds may remain unavailable for withdrawal while an
                  order is being fulfilled or while delivery, customer
                  protection, dispute or settlement conditions remain
                  outstanding.
                </p>

                <p className="mt-4">
                  A vendor&apos;s available balance is not necessarily equal to the
                  gross amount paid by customers because commissions, refunds,
                  adjustments and other applicable deductions may apply.
                </p>
              </section>

              {/* 18 */}
              <section>
                <SectionTitle number="18" title="Vendor Withdrawals" />

                <p>
                  Vendors may request withdrawals from eligible available
                  balances according to the current payout rules.
                </p>

                <p className="mt-4">
                  Vendors are responsible for providing accurate payout
                  information.
                </p>

                <p className="mt-4">
                  Abuad Supply may delay, review, reject or hold a withdrawal
                  where reasonably necessary to investigate suspected fraud,
                  disputed transactions, account issues, compliance concerns or
                  other legitimate risks.
                </p>
              </section>

              {/* 19 */}
              <section>
                <SectionTitle number="19" title="Delivery and Fulfilment" />

                <p>
                  Delivery arrangements may differ depending on the vendor,
                  product, customer location and delivery method.
                </p>

                <p className="mt-4">
                  Eligible campus orders may be delivered to supported hostel,
                  room or campus locations.
                </p>

                <p className="mt-4">
                  Customers must provide sufficiently accurate delivery
                  information and should cooperate reasonably with delivery
                  arrangements.
                </p>

                <p className="mt-4">
                  Vendors must prepare and hand over orders according to the
                  applicable fulfilment process.
                </p>
              </section>

              {/* 20 */}
              <section>
                <SectionTitle number="20" title="Proof of Delivery" />

                <p>
                  Depending on the order and delivery workflow, Abuad Supply
                  may use delivery confirmation methods including an OTP,
                  customer confirmation, photograph, signature or another
                  verification mechanism.
                </p>

                <p className="mt-4">
                  Users must not falsely confirm delivery information or provide
                  fraudulent delivery evidence.
                </p>
              </section>

              {/* 21 */}
              <section>
                <SectionTitle number="21" title="Order Cancellation" />

                <p>
                  Cancellation may be available depending on the status of the
                  order and the applicable marketplace rules.
                </p>

                <p className="mt-4">
                  A cancellation request may not be possible after an order has
                  progressed to fulfilment, dispatch, delivery or another
                  irreversible stage.
                </p>

                <p className="mt-4">
                  Vendors should not cancel accepted orders without a legitimate
                  reason.
                </p>
              </section>

              {/* 22 */}
              <section>
                <SectionTitle number="22" title="Order, Payment and Delivery Support" />

                <p>
                  Abuad Supply does not currently operate a general product return or
                  refund program. Customers should review product information and order
                  details carefully before completing a purchase.
                </p>

                <p className="mt-4">
                  If you experience an issue with your payment, such as a failed payment,
                  incorrect payment status or being charged without the order being
                  completed, please contact Abuad Supply support with your order and
                  payment details so the issue can be reviewed.
                </p>

                <p className="mt-4">
                  If you experience a delivery issue, including a delayed, missing or
                  incorrectly handled order, please contact Abuad Supply support with your
                  order number and relevant delivery information.
                </p>

                <p className="mt-4">
                  Where an issue is reported, Abuad Supply may review the relevant
                  transaction, order and delivery information and provide appropriate
                  assistance based on the circumstances.
                </p>

                <p className="mt-4">
                  Contacting support does not automatically create an entitlement to a
                  return, refund, replacement or other remedy unless Abuad Supply expressly
                  agrees to provide one in the particular circumstances.
                </p>
              </section>

              {/* 23 */}
              <section>
                <SectionTitle number="23" title="Disputes and Investigations" />

                <p>
                  Abuad Supply may investigate disputes involving customers,
                  vendors, deliveries, payments, product descriptions or other
                  marketplace activity.
                </p>

                <p className="mt-4">
                  Users may be asked to provide information or evidence relevant
                  to an investigation, including photographs, order details,
                  payment references, delivery information or communications.
                </p>

                <p className="mt-4">
                  Abuad Supply may take reasonable action based on the
                  information available to it, subject to applicable law.
                </p>
              </section>

              {/* 24 */}
              <section>
                <SectionTitle number="24" title="Reviews and Ratings" />

                <p>
                  Customers may be permitted to rate or review eligible
                  purchases.
                </p>

                <p className="mt-4">
                  Reviews must represent the reviewer&apos;s genuine experience.
                </p>

                <p className="mt-4">
                  Users must not create fake reviews, manipulate ratings,
                  impersonate another customer, coordinate fraudulent reviews
                  or use reviews to threaten or extort another user.
                </p>

                <p className="mt-4">
                  Abuad Supply may moderate or remove reviews that violate
                  marketplace rules or applicable law.
                </p>
              </section>

              {/* 25 */}
              <section>
                <SectionTitle number="25" title="Promotions, Coupons and Discounts" />

                <p>
                  Abuad Supply may provide promotional campaigns, discounts,
                  coupons, referral programs, loyalty benefits or other
                  incentives.
                </p>

                <p className="mt-4">
                  Every promotion may have its own eligibility requirements,
                  minimum purchase conditions, expiry date, product limitations
                  or other restrictions.
                </p>

                <p className="mt-4">
                  Users must not manipulate, duplicate, transfer, exploit or
                  abuse promotions contrary to their intended terms.
                </p>
              </section>

              {/* 26 */}
              <section>
                <SectionTitle number="26" title="Sponsored Products and Marketplace Visibility" />

                <p>
                  Vendors may have access to paid promotional or sponsored
                  placement opportunities.
                </p>

                <p className="mt-4">
                  Paid placement does not necessarily guarantee a sale, a
                  particular ranking position or continued visibility.
                </p>

                <p className="mt-4">
                  Sponsored products remain subject to product quality,
                  availability, marketplace rules and applicable listing
                  requirements.
                </p>
              </section>

            {/* 27 */}
            <section>
              <SectionTitle number="27" title="Loyalty and Rewards" />

              <p>
                Abuad Supply does not currently operate a loyalty, points or rewards
                program.
              </p>

              <p className="mt-4">
                Customers should not expect points, rewards, loyalty benefits, cashback or
                similar incentives unless Abuad Supply officially introduces such a
                program and provides the applicable terms.
              </p>

              <p className="mt-4">
                If a loyalty or rewards program is introduced in the future, Abuad Supply
                may publish separate terms explaining how the program works, including any
                eligibility requirements, earning rules, redemption conditions,
                limitations and expiration rules.
              </p>
            </section>

              {/* 28 */}
              <section>
                <SectionTitle number="28" title="Prohibited Conduct" />

                <p>Users must not:</p>

                <ul className="list-disc pl-6 mt-4 space-y-2">
                  <li>Use the Platform for unlawful purposes.</li>
                  <li>Commit fraud or facilitate fraudulent transactions.</li>
                  <li>Provide false or misleading information.</li>
                  <li>Impersonate another person or business.</li>
                  <li>Manipulate reviews, rankings or marketplace activity.</li>
                  <li>Attempt to bypass applicable marketplace fees.</li>
                  <li>Attempt to circumvent account restrictions.</li>
                  <li>
                    Abuse payment, refund, promotion or loyalty systems.
                  </li>
                  <li>
                    Interfere with the Platform&apos;s normal operation or security.
                  </li>
                  <li>
                    Upload malicious code, harmful software or unauthorized
                    content.
                  </li>
                  <li>
                    Harass, threaten or defraud customers, vendors, delivery
                    personnel or Abuad Supply staff.
                  </li>
                </ul>
              </section>

              {/* 29 */}
              <section>
                <SectionTitle number="29" title="Intellectual Property" />

                <p>
                  Abuad Supply and its licensors retain rights in the Platform,
                  software, branding, logos, designs, interface, original
                  content and other intellectual property belonging to Abuad
                  Supply.
                </p>

                <p className="mt-4">
                  Users may not copy, reproduce, modify, distribute, scrape,
                  reverse engineer, resell or commercially exploit Abuad
                  Supply&apos;s intellectual property except where expressly
                  permitted by law or written permission.
                </p>

                <p className="mt-4">
                  Vendors remain responsible for ensuring that their uploaded
                  photographs, logos, descriptions, videos and other materials
                  do not infringe another person&apos;s intellectual-property rights.
                </p>
              </section>

              {/* 30 */}
              <section>
                <SectionTitle number="30" title="Vendor Content Licence" />

                <p>
                  By uploading product information, photographs, descriptions,
                  logos or other content to Abuad Supply, a vendor grants Abuad
                  Supply a non-exclusive permission to use that content as
                  reasonably necessary to operate, display, advertise and
                  promote the vendor&apos;s listing and marketplace presence.
                </p>

                <p className="mt-4">
                  Vendors remain responsible for having the necessary rights to
                  provide that content.
                </p>
              </section>

              {/* 31 */}
              <section>
                <SectionTitle number="31" title="Third-Party Services" />

                <p>
                  Certain parts of Abuad Supply may depend on third-party
                  services such as payment processors, authentication
                  providers, cloud infrastructure, delivery services, analytics
                  services or other technology providers.
                </p>

                <p className="mt-4">
                  Third-party services may have their own terms, policies,
                  availability and technical limitations.
                </p>

                <p className="mt-4">
                  Abuad Supply is not responsible for matters exclusively
                  controlled by a third-party provider, although Abuad Supply
                  may assist with support where reasonably appropriate.
                </p>
              </section>

              {/* 32 */}
              <section>
                <SectionTitle number="32" title="Privacy and Personal Data" />

                <p>
                  Abuad Supply may collect and process personal information
                  necessary to operate accounts, process purchases, provide
                  delivery, prevent fraud, provide customer support, operate
                  vendor services and fulfil other legitimate business and
                  legal purposes.
                </p>

                <p className="mt-4">
                  Our Privacy Policy explains how personal information is
                  collected, used, stored, disclosed and protected.
                </p>

                <p className="mt-4">
                  Users should review the Privacy Policy alongside these Terms.
                </p>
              </section>

              {/* 33 */}
              <section>
                <SectionTitle number="33" title="Electronic Communications" />

                <p>
                  By using Abuad Supply, you agree that the Platform may
                  communicate with you electronically regarding your account,
                  orders, payments, deliveries, vendor activity, security,
                  support and other service-related matters.
                </p>

                <p className="mt-4">
                  Transactional communications may be sent through email,
                  notifications, SMS, WhatsApp or other communication channels
                  made available by Abuad Supply.
                </p>
              </section>
              {/* 34 */}
              <section>
                <SectionTitle number="34" title="Customer and Vendor Communications" />

                <p>
                  Customers and vendors do not have direct communication channels with each
                  other through the Platform. Communication regarding orders, products,
                  payments, deliveries or other marketplace matters is handled through
                  Abuad Supply.
                </p>

                <p className="mt-4">
                  Customers and vendors may contact Abuad Supply through the communication or
                  support channels made available on the Platform. Abuad Supply may review
                  the information provided and communicate with the relevant party where
                  necessary to assist with a marketplace-related matter.
                </p>

                <p className="mt-4">
                  Users must not attempt to bypass Abuad Supply&apos;s communication
                  channels, obtain another user&apos;s private contact information through
                  the Platform, or use the Platform to arrange unauthorized direct
                  transactions.
                </p>

                <p className="mt-4">
                  Abuad Supply may restrict or take other appropriate action where a user
                  attempts to misuse the Platform&apos;s communication or support channels.
                </p>
              </section>

              {/* 35 */}
              <section>
                <SectionTitle number="35" title="Account Suspension and Termination" />

                <p>
                  Abuad Supply may restrict, suspend or terminate an account
                  where reasonably necessary due to violations of these Terms,
                  fraud concerns, security risks, non-payment, prohibited
                  activity, repeated customer harm, inaccurate verification
                  information or other legitimate reasons.
                </p>

                <p className="mt-4">
                  Where appropriate, Abuad Supply may remove listings, pause
                  selling privileges, restrict withdrawals or prevent access
                  to particular marketplace features.
                </p>

                <p className="mt-4">
                  Account restrictions do not automatically cancel outstanding
                  obligations relating to existing orders, refunds, disputes or
                  other transactions.
                </p>
              </section>

              {/* 36 */}
              <section>
                <SectionTitle number="36" title="Marketplace Availability" />

                <p>
                  Abuad Supply aims to keep the Platform available and
                  functional but does not guarantee uninterrupted or error-free
                  operation.
                </p>

                <p className="mt-4">
                  The Platform may occasionally be unavailable because of
                  maintenance, updates, technical failures, security events,
                  third-party service interruptions or circumstances outside
                  Abuad Supply&apos;s reasonable control.
                </p>
              </section>

              {/* 37 */}
              <section>
                <SectionTitle number="37" title="Disclaimers" />

                <p>
                  Product listings are generally supplied by third-party
                  vendors. Vendors are responsible for the legality,
                  authenticity, quality, accuracy and fulfilment of their
                  products and services, subject to applicable law.
                </p>

                <p className="mt-4">
                  Abuad Supply may provide marketplace tools and oversight but
                  does not guarantee that every vendor, product, description,
                  delivery estimate or customer review will always be accurate,
                  available or error-free.
                </p>

                <p className="mt-4">
                  Nothing in these Terms is intended to remove rights or
                  protections that cannot legally be excluded.
                </p>
              </section>

              {/* 38 */}
              <section>
                <SectionTitle number="38" title="Limitation of Liability" />

                <p>
                  To the fullest extent permitted by applicable law, Abuad
                  Supply and its directors, employees, agents, partners,
                  suppliers and affiliates shall not be responsible for
                  indirect, incidental, special, consequential or punitive
                  losses arising from use of the Platform.
                </p>

                <p className="mt-4">
                  This may include loss of profits, business interruption,
                  goodwill, data or other intangible losses where legally
                  permitted.
                </p>

                <p className="mt-4">
                  Nothing in this section limits liability that cannot lawfully
                  be limited or excluded.
                </p>
              </section>

              {/* 39 */}
              <section>
                <SectionTitle number="39" title="Indemnification" />

                <p>
                  To the extent permitted by applicable law, a user may be
                  responsible for losses, claims, liabilities or reasonable
                  expenses arising from their unlawful conduct, violation of
                  these Terms, infringement of third-party rights, fraudulent
                  activity or misuse of the Platform.
                </p>
              </section>

              {/* 40 */}
              <section>
                <SectionTitle number="40" title="Dispute Resolution" />

                <p>
                  We encourage customers and vendors to contact Abuad Supply
                  support first so that marketplace disputes can be reviewed
                  and resolved where possible.
                </p>

                <p className="mt-4">
                  Users should provide relevant order numbers, transaction
                  references and other information reasonably necessary to
                  investigate a dispute.
                </p>

                <p className="mt-4">
                  Nothing in this section prevents a person from exercising
                  rights or remedies available under applicable law.
                </p>
              </section>

              {/* 41 */}
              <section>
                <SectionTitle number="41" title="Governing Law" />

                <p>
                  These Terms are intended to be governed by the applicable laws
                  of the Federal Republic of Nigeria, subject to any mandatory
                  legal rights or protections that apply to a particular user
                  or transaction.
                </p>
              </section>

              {/* 42 */}
              <section>
                <SectionTitle number="42" title="Changes to These Terms" />

                <p>
                  Abuad Supply may update these Terms when reasonably necessary
                  to reflect changes in the Platform, business operations,
                  marketplace rules, security requirements, payment systems,
                  legal requirements or available services.
                </p>

                <p className="mt-4">
                  The updated version will be published on the Platform with a
                  revised effective or update date.
                </p>

                <p className="mt-4">
                  Continued use of the Platform after updated Terms become
                  effective may constitute acceptance of the updated Terms to
                  the extent permitted by applicable law.
                </p>
              </section>

              {/* 43 */}
              <section>
                <SectionTitle number="43" title="Severability" />

                <p>
                  If any provision of these Terms is determined to be invalid,
                  unlawful or unenforceable, that provision shall be interpreted
                  or limited to the extent necessary and the remaining
                  provisions shall continue in effect to the extent permitted
                  by law.
                </p>
              </section>

              {/* 44 */}
              <section>
                <SectionTitle number="44" title="No Waiver" />

                <p>
                  Failure by Abuad Supply to enforce a particular provision at
                  one time does not mean that Abuad Supply waives its right to
                  enforce that provision later.
                </p>
              </section>

              {/* 45 */}
              <section>
                <SectionTitle number="45" title="Entire Agreement" />

                <p>
                  These Terms, together with the Privacy Policy, applicable
                  marketplace policies, vendor rules, product-specific terms
                  and other terms expressly incorporated by reference, form the
                  agreement governing your use of the applicable Abuad Supply
                  services.
                </p>
              </section>

              {/* 46 */}
              <section>
                <SectionTitle number="46" title="Contact and Support" />

                <p>
                  For questions regarding orders, accounts, payments, vendor
                  registration, refunds or other marketplace matters, use the
                  official Abuad Supply support channels made available on the
                  Platform.
                </p>

                <p className="mt-4">
                  When contacting support about a transaction, provide the
                  relevant order number or payment reference where available.
                </p>
              </section>

              {/* Final */}
              <section className="border-t border-slate-200 pt-10">
                <div className="rounded-3xl bg-slate-950 text-white p-6 md:p-8">
                  <h2 className="text-xl md:text-2xl font-extrabold">
                    Thank you for using Abuad Supply.
                  </h2>

                  <p className="text-xs sm:text-sm text-slate-300 mt-3 leading-relaxed">
                    Our goal is to provide a convenient marketplace for
                    customers and a reliable platform for approved vendors.
                    Please use the marketplace honestly, protect your account,
                    provide accurate information and treat other users
                    respectfully.
                  </p>

                  <p className="text-[10px] sm:text-xs text-slate-400 mt-4">
                    Last Updated: {lastUpdated}
                  </p>
                </div>
              </section>

            </div>
          </article>
        </div>
      </main>

      <Footer />
    </div>
  );
};

/* =========================================================
   Reusable heading
========================================================= */

const SectionTitle = ({
  number,
  title,
}) => (
  <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-4 pb-2 border-b border-slate-200 flex items-start gap-3">
    <span className="text-blue-600 shrink-0">{number}.</span>
    <span>{title}</span>
  </h2>
);

export default TermsOfService;