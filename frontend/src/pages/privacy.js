import React from 'react';
import Head from 'next/head';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

const PrivacyPolicy = () => {
  const lastUpdated = 'September 16, 2026';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Head>
        <title>Privacy Policy | Abuad Supply</title>
        <meta
          name="description"
          content="Learn how Abuad Supply collects, uses, stores and protects personal information when you use our marketplace, shop, sell, make payments or use our services."
        />
      </Head>

      <Header />

      <main className="flex-grow">
        {/* =========================================================
            HERO
        ========================================================== */}
        <section className="bg-slate-950 text-white">
          <div className="container mx-auto px-4 py-12 md:py-20">
            <div className="max-w-4xl mx-auto">
              <div className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 border border-white/10 text-xs font-semibold text-slate-300 mb-4">
                Privacy & Data Protection
              </div>

              <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">
                Privacy Policy
              </h1>

              <p className="text-sm md:text-base text-slate-300 mt-4 max-w-3xl leading-relaxed">
                This Privacy Policy explains how Abuad Supply collects, uses,
                stores, protects and shares personal information when you use
                our website, marketplace, customer services or vendor services.
              </p>

              <p className="text-xs text-slate-400 mt-5">
                Last Updated: {lastUpdated}
              </p>
            </div>
          </div>
        </section>

        <div className="container mx-auto px-4 py-10 md:py-16">
          <article className="max-w-4xl mx-auto bg-white rounded-3xl shadow-sm border border-slate-200 p-6 sm:p-8 md:p-12">

            {/* =====================================================
                IMPORTANT NOTICE
            ====================================================== */}
            <div className="mb-10 rounded-2xl border border-blue-200 bg-blue-50 p-5">
              <h2 className="text-sm md:text-base font-bold text-blue-900">
                Please read this carefully
              </h2>

              <p className="text-xs sm:text-sm text-blue-800 mt-2 leading-relaxed">
                This Privacy Policy applies to customers, vendors and other
                people who interact with Abuad Supply. Different features may
                require different information. We only seek to collect
                information that is reasonably relevant to operating the
                applicable service, subject to applicable law.
              </p>

              <p className="text-xs sm:text-sm text-blue-800 mt-2 leading-relaxed">
                By using Abuad Supply, you acknowledge that your information
                may be processed as described in this policy and in accordance
                with applicable data-protection law.
              </p>
            </div>

            <div className="space-y-12 text-slate-700 leading-relaxed">

              {/* 1 */}
              <section>
                <SectionTitle number="1" title="Who We Are" />

                <p>
                  Abuad Supply is an online marketplace that connects customers
                  with approved vendors offering products and services.
                </p>

                <p className="mt-4">
                  In providing the marketplace, Abuad Supply may process
                  personal information to operate accounts, facilitate
                  purchases, support vendors, coordinate fulfilment, process
                  payments, provide customer support, improve the Platform,
                  prevent fraud and comply with legal obligations.
                </p>
              </section>

              {/* 2 */}
              <section>
                <SectionTitle number="2" title="Scope of This Privacy Policy" />

                <p>
                  This Privacy Policy applies to personal information collected
                  through or in connection with:
                </p>

                <ul className="list-disc pl-6 mt-4 space-y-2">
                  <li>The Abuad Supply website.</li>
                  <li>Customer accounts and profiles.</li>
                  <li>Vendor accounts and dashboards.</li>
                  <li>Orders, payments and transactions.</li>
                  <li>Delivery and fulfilment activities.</li>
                  <li>Customer and vendor support.</li>
                  <li>Product reviews and marketplace interactions.</li>
                  <li>Marketing and promotional communications.</li>
                  <li>Other Abuad Supply services that link to this Policy.</li>
                </ul>

                <p className="mt-4">
                  Third-party websites or services that are linked to Abuad
                  Supply may have their own privacy policies.
                </p>
              </section>

              {/* 3 */}
              <section>
                <SectionTitle number="3" title="Information We Collect" />

                <p>
                  The information we collect depends on how you use Abuad
                  Supply.
                </p>

                <div className="mt-5 space-y-4">

                  <DataBox
                    title="Identity Information"
                    items={[
                      'First name and last name.',
                      'Username or account identifier.',
                      'Profile information you choose to provide.',
                      'Vendor identity information where applicable.',
                    ]}
                  />

                  <DataBox
                    title="Contact Information"
                    items={[
                      'Email address.',
                      'Telephone or mobile number.',
                      'Delivery contact information.',
                      'Business contact information for vendors.',
                    ]}
                  />

                  <DataBox
                    title="Delivery Information"
                    items={[
                      'Street address, city, state, landmark or other delivery location information.',
                      'Delivery instructions.',
                      'Information necessary for riders or fulfilment personnel to complete delivery.',
                    ]}
                  />

                  <DataBox
                    title="Account Information"
                    items={[
                      'Login and authentication information.',
                      'Account preferences.',
                      'Vendor account status and related information.',
                      'Account activity and relevant support history.',
                    ]}
                  />

                  <DataBox
                    title="Transaction Information"
                    items={[
                      'Products or services purchased.',
                      'Order quantities and variants.',
                      'Order dates and times.',
                      'Transaction references.',
                      'Refunds, cancellations and disputes.',
                      'Vendor sales and marketplace transaction information.',
                    ]}
                  />

                  <DataBox
                    title="Payment Information"
                    items={[
                      'Payment status and transaction references.',
                      'Payment method information necessary to process a transaction.',
                      'Information received from our payment provider.',
                    ]}
                  />

                  <DataBox
                    title="Vendor Verification Information"
                    items={[
                      'Vendor identity and contact information where required.',
                      'Store location and dispatch details where applicable.',
                      'Business information.',
                      'Business registration or supporting documents where required.',
                      'Verification information needed for vendor approval or compliance.',
                    ]}
                  />

                  <DataBox
                    title="Communications"
                    items={[
                      'Messages sent to Abuad Supply support.',
                      'Relevant communications between users and marketplace participants through supported Platform features.',
                      'Responses to surveys, feedback or customer-service requests.',
                    ]}
                  />

                  <DataBox
                    title="Technical Information"
                    items={[
                      'IP address or similar network information.',
                      'Browser and device information.',
                      'Operating system and device type.',
                      'Pages visited and interactions with the Platform.',
                      'Technical logs, timestamps and security events.',
                    ]}
                  />
                </div>
              </section>

              {/* 4 */}
              <section>
                <SectionTitle number="4" title="Information Collected Automatically" />

                <p>
                  When you use Abuad Supply, certain technical information may
                  be collected automatically.
                </p>

                <ul className="list-disc pl-6 mt-4 space-y-2">
                  <li>IP address and approximate network information.</li>
                  <li>Browser type and version.</li>
                  <li>Device type and operating system.</li>
                  <li>Pages or features accessed.</li>
                  <li>Session activity and timestamps.</li>
                  <li>Error logs and diagnostic information.</li>
                  <li>Information about how the Platform is used.</li>
                </ul>

                <p className="mt-4">
                  This information can help us maintain security, diagnose
                  technical problems, understand Platform performance and
                  improve the customer and vendor experience.
                </p>
              </section>

              {/* 5 */}
              <section>
                <SectionTitle number="5" title="Cookies and Similar Technologies" />

                <p>
                  Abuad Supply may use cookies, local storage, pixels, analytics
                  technologies or similar mechanisms to operate the Platform
                  and remember information.
                </p>

                <p className="mt-4">
                  These technologies may be used for purposes such as:
                </p>

                <ul className="list-disc pl-6 mt-4 space-y-2">
                  <li>Keeping users signed in.</li>
                  <li>Maintaining shopping cart functionality.</li>
                  <li>Remembering preferences.</li>
                  <li>Understanding Platform usage.</li>
                  <li>Detecting suspicious activity.</li>
                  <li>Improving performance and user experience.</li>
                </ul>

                <p className="mt-4">
                  Disabling certain cookies or browser storage may affect the
                  functionality of parts of the Platform.
                </p>
              </section>

              {/* 6 */}
              <section>
                <SectionTitle number="6" title="How We Use Personal Information" />

                <p>
                  We may use personal information for purposes including:
                </p>

                <ul className="list-disc pl-6 mt-4 space-y-2">
                  <li>Creating and maintaining user accounts.</li>
                  <li>Processing customer orders.</li>
                  <li>Processing vendor registrations and approvals.</li>
                  <li>Facilitating payments.</li>
                  <li>Coordinating delivery and fulfilment.</li>
                  <li>Providing customer and vendor support.</li>
                  <li>Handling returns, refunds and disputes.</li>
                  <li>Preventing fraud and abuse.</li>
                  <li>Securing the Platform.</li>
                  <li>Improving products, services and Platform performance.</li>
                  <li>Managing subscriptions and vendor services.</li>
                  <li>Providing relevant notifications.</li>
                  <li>Sending marketing communications where permitted.</li>
                  <li>Complying with legal and regulatory obligations.</li>
                </ul>
              </section>

              {/* 7 */}
              <section>
                <SectionTitle number="7" title="Legal Bases for Processing" />

                <p>
                  Depending on the circumstances and applicable law, we may
                  process personal information because:
                </p>

                <ul className="list-disc pl-6 mt-4 space-y-2">
                  <li>
                    Processing is necessary to provide a service or perform a
                    contract with you.
                  </li>
                  <li>
                    Processing is necessary for legitimate business,
                    security or operational interests.
                  </li>
                  <li>
                    Processing is necessary to comply with a legal or
                    regulatory obligation.
                  </li>
                  <li>
                    You have provided consent where consent is legally required.
                  </li>
                  <li>
                    Another lawful basis available under applicable data
                    protection law applies.
                  </li>
                </ul>
              </section>

              {/* 8 */}
              <section>
                <SectionTitle number="8" title="Payment Processing" />

                <p>
                  Abuad Supply may use third-party payment processors,
                  including Paystack, to process eligible transactions.
                </p>

                <p className="mt-4">
                  Payment information may be transmitted directly to the
                  relevant payment provider through the applicable payment
                  process.
                </p>

                <p className="mt-4">
                  Abuad Supply generally does not need to store your full
                  payment-card credentials in order to provide the marketplace
                  service. Payment providers may process and store payment
                  information according to their own security practices and
                  privacy terms.
                </p>

                <p className="mt-4">
                  We may retain transaction references, payment status,
                  amounts, dates and other information needed for reconciliation,
                  refunds, disputes, accounting, security and legal compliance.
                </p>
              </section>

              {/* 9 */}
              <section>
                <SectionTitle number="9" title="Vendor Data and Verification" />

                <p>
                  Vendors may be required to provide additional information
                  because selling through Abuad Supply involves additional
                  verification and operational requirements.
                </p>

                <p className="mt-4">
                  Depending on your account, information may include identity
                  information, store profile, business details,
                  supporting documents, payout information and other data
                  reasonably necessary for vendor onboarding.
                </p>

                <p className="mt-4">
                  Vendor verification information may be used to assess
                  eligibility, prevent fraud, protect customers, administer the
                  marketplace and comply with applicable obligations.
                </p>
              </section>

              {/* 10 */}
              <section>
                <SectionTitle number="10" title="Delivery and Location Information" />

                <p>
                  If you purchase a product requiring delivery, Abuad Supply
                  may process information needed to complete the delivery.
                </p>

                <p className="mt-4">
                  This may include your phone number, street address, city,
                  state, delivery instructions or other information needed
                  by the vendor or delivery personnel.
                </p>

                <p className="mt-4">
                  We seek to limit delivery information to what is reasonably
                  necessary for the relevant fulfilment process.
                </p>
              </section>

              {/* 11 */}
              <section>
                <SectionTitle number="11" title="Sharing Information with Vendors" />

                <p>
                  Where necessary to fulfil an order, certain customer
                  information may be shared with the relevant vendor.
                </p>

                <p className="mt-4">
                  For example, a vendor may need the customer&apos;s name,
                  applicable delivery information, phone number or order
                  details to prepare and fulfil an order.
                </p>

                <p className="mt-4">
                  Vendors may only use customer information for legitimate
                  marketplace purposes and should not misuse, sell, disclose or
                  retain customer information beyond what is permitted.
                </p>
              </section>

              {/* 12 */}
              <section>
                <SectionTitle number="12" title="Sharing Information with Delivery Personnel" />

                <p>
                  Where delivery is provided through riders, couriers or other
                  fulfilment personnel, relevant order and delivery information
                  may be shared with them so the order can be delivered.
                </p>

                <p className="mt-4">
                  Information may include delivery location, customer contact
                  information and order identifiers where reasonably necessary.
                </p>
              </section>

              {/* 13 */}
              <section>
                <SectionTitle number="13" title="Service Providers and Third Parties" />

                <p>
                  Abuad Supply may use trusted third-party providers to operate
                  parts of the Platform.
                </p>

                <p className="mt-4">
                  Depending on the services currently enabled, these providers
                  may support areas such as:
                </p>

                <ul className="list-disc pl-6 mt-4 space-y-2">
                  <li>Payment processing.</li>
                  <li>Authentication and account security.</li>
                  <li>Cloud hosting and infrastructure.</li>
                  <li>Image and file storage.</li>
                  <li>Email delivery.</li>
                  <li>SMS or notification delivery.</li>
                  <li>Analytics and monitoring.</li>
                  <li>Customer support.</li>
                  <li>Fraud detection and security.</li>
                  <li>Delivery or logistics services.</li>
                </ul>

                <p className="mt-4">
                  These providers may process information on our behalf or
                  independently according to their contractual obligations and
                  applicable privacy policies.
                </p>
              </section>

              {/* 14 */}
              <section>
                <SectionTitle number="14" title="Authentication and Account Security" />

                <p>
                  Abuad Supply may use an authentication provider to manage
                  account sign-in, verification, sessions and security.
                </p>

                <p className="mt-4">
                  Authentication providers may process information such as
                  email addresses, account identifiers, session information,
                  authentication events and security information.
                </p>
              </section>

              {/* 15 */}
              <section>
                <SectionTitle number="15" title="Marketing and Promotional Communications" />

                <p>
                  Abuad Supply may send service-related notifications about
                  orders, payments, deliveries, security, account activity and
                  vendor activity.
                </p>

                <p className="mt-4">
                  Where permitted, we may also send promotional communications
                  about products, deals, campaigns, rewards or other services.
                </p>

                <p className="mt-4">
                  Where marketing consent or an opt-out mechanism is required,
                  you may withdraw or manage your marketing preferences using
                  the available options.
                </p>
              </section>

              {/* 16 */}
              <section>
                <SectionTitle number="16" title="Order and Transaction Records" />

                <p>
                  We may retain records relating to orders and transactions for
                  purposes including:
                </p>

                <ul className="list-disc pl-6 mt-4 space-y-2">
                  <li>Order fulfilment.</li>
                  <li>Customer support.</li>
                  <li>Payment reconciliation.</li>
                  <li>Refunds and disputes.</li>
                  <li>Vendor settlements.</li>
                  <li>Fraud prevention.</li>
                  <li>Accounting and recordkeeping.</li>
                  <li>Legal and regulatory compliance.</li>
                </ul>
              </section>

              {/* 17 */}
              <section>
                <SectionTitle number="17" title="Reviews and Marketplace Content" />

                <p>
                  If you submit a review, rating, question, comment, image or
                  other marketplace content, information associated with that
                  content may be visible to other users depending on the
                  relevant feature.
                </p>

                <p className="mt-4">
                  You should avoid publishing personal information about
                  yourself or another person in publicly visible reviews or
                  marketplace content unless it is appropriate and necessary.
                </p>
              </section>

              {/* 18 */}
              <section>
                <SectionTitle number="18" title="Fraud Prevention and Security Monitoring" />

                <p>
                  We may process information to detect, investigate and prevent
                  fraud, abuse, unauthorized access and other activity that
                  could harm customers, vendors or Abuad Supply.
                </p>

                <p className="mt-4">
                  This may include analysing account activity, payment events,
                  login events, unusual order patterns, device information and
                  transaction histories.
                </p>
              </section>

              {/* 19 */}
              <section>
                <SectionTitle number="19" title="How Long We Keep Information" />

                <p>
                  We retain personal information only for as long as reasonably
                  necessary for the purposes described in this Policy,
                  including fulfilling legal, accounting, security, dispute
                  resolution and recordkeeping requirements.
                </p>

                <p className="mt-4">
                  Retention periods can differ depending on the type of
                  information and why it was collected.
                </p>

                <p className="mt-4">
                  For example, account information may be retained while an
                  account remains active, while transaction and dispute records
                  may need to be retained for longer periods.
                </p>
              </section>

              {/* 20 */}
              <section>
                <SectionTitle number="20" title="Deleting Your Account" />

                <p>
                  Depending on the available account functionality, you may
                  request deletion or closure of your account.
                </p>

                <p className="mt-4">
                  Deleting an account may not immediately require us to delete
                  every piece of information where retention is necessary or
                  permitted by law.
                </p>

                <p className="mt-4">
                  We may retain limited information where necessary to:
                </p>

                <ul className="list-disc pl-6 mt-4 space-y-2">
                  <li>Complete existing transactions.</li>
                  <li>Resolve disputes.</li>
                  <li>Prevent fraud.</li>
                  <li>Meet legal requirements.</li>
                  <li>Maintain appropriate business records.</li>
                  <li>Protect legal rights and interests.</li>
                </ul>
              </section>

              {/* 21 */}
              <section>
                <SectionTitle number="21" title="Your Privacy Rights" />

                <p>
                  Subject to applicable law and any lawful limitations, you
                  may have rights relating to your personal information,
                  including rights to:
                </p>

                <ul className="list-disc pl-6 mt-4 space-y-2">
                  <li>Request access to personal information we hold about you.</li>
                  <li>Request correction of inaccurate information.</li>
                  <li>Request deletion where legally available.</li>
                  <li>Object to or restrict certain processing where applicable.</li>
                  <li>Withdraw consent where processing relies on consent.</li>
                  <li>Request information about how your data is processed.</li>
                  <li>Raise a complaint regarding our handling of personal information.</li>
                </ul>

                <p className="mt-4">
                  These rights may be subject to legal exceptions, security
                  requirements, contractual obligations or other lawful
                  limitations.
                </p>
              </section>

              {/* 22 */}
              <section>
                <SectionTitle number="22" title="How to Exercise Your Rights" />

                <p>
                  To make a privacy request, contact Abuad Supply using the
                  contact details provided below.
                </p>

                <p className="mt-4">
                  We may need to verify your identity before acting on a
                  request. This is intended to protect you and prevent
                  unauthorized access to personal information.
                </p>

                <p className="mt-4">
                  Please provide enough information for us to understand the
                  request and locate the relevant account or information.
                </p>
              </section>

              {/* 23 */}
              <section>
                <SectionTitle number="23" title="Data Accuracy" />

                <p>
                  We aim to maintain accurate personal information, but we rely
                  on users to keep information in their accounts reasonably
                  current.
                </p>

                <p className="mt-4">
                  You should update information such as your email, telephone
                  number, delivery details and vendor information when it
                  changes.
                </p>
              </section>

              {/* 24 */}
              <section>
                <SectionTitle number="24" title="Data Security" />

                <p>
                  Abuad Supply uses reasonable technical and organizational
                  safeguards designed to protect personal information against
                  unauthorized access, loss, misuse, alteration or disclosure.
                </p>

                <p className="mt-4">
                  Security measures may include access controls,
                  authentication mechanisms, encryption or secure transmission
                  where appropriate, monitoring, backups and other operational
                  safeguards.
                </p>

                <p className="mt-4">
                  However, no internet or electronic storage system can be
                  guaranteed to be completely secure.
                </p>
              </section>

              {/* 25 */}
              <section>
                <SectionTitle number="25" title="Security Incidents" />

                <p>
                  If Abuad Supply becomes aware of a personal-data security
                  incident, we may investigate the incident and take reasonable
                  steps to contain, remediate and prevent recurrence.
                </p>

                <p className="mt-4">
                  Where notification is required by applicable law, we will
                  follow the applicable notification requirements.
                </p>
              </section>

              {/* 26 */}
              <section>
                <SectionTitle number="26" title="Children and Young Users" />

                <p>
                  Abuad Supply is a general marketplace and is not intentionally
                  designed to collect unnecessary personal information from
                  children.
                </p>

                <p className="mt-4">
                  Users should only create and use accounts when they meet the
                  applicable legal and Platform eligibility requirements.
                </p>

                <p className="mt-4">
                  If you believe that a child has provided personal information
                  to Abuad Supply inappropriately, contact us so that we can
                  review the situation and take appropriate action.
                </p>
              </section>

              {/* 27 */}
              <section>
                <SectionTitle number="27" title="International Data Transfers" />

                <p>
                  Some Abuad Supply service providers or technology
                  infrastructure may operate in countries outside Nigeria.
                </p>

                <p className="mt-4">
                  Where personal information is transferred across borders, we
                  will seek to do so in accordance with applicable data
                  protection requirements and appropriate safeguards.
                </p>
              </section>

              {/* 28 */}
              <section>
                <SectionTitle number="28" title="Vendor Responsibilities When Handling Customer Data" />

                <p>
                  Vendors may receive limited customer information when
                  necessary to fulfil orders.
                </p>

                <p className="mt-4">
                  Vendors should:
                </p>

                <ul className="list-disc pl-6 mt-4 space-y-2">
                  <li>Use customer information only for legitimate order purposes.</li>
                  <li>Protect customer information from unauthorized access.</li>
                  <li>Not sell or misuse customer information.</li>
                  <li>Not use customer information for unrelated marketing without an appropriate legal basis.</li>
                  <li>Not disclose customer information unnecessarily.</li>
                  <li>Delete or securely dispose of information when it is no longer needed where appropriate.</li>
                </ul>
              </section>

              {/* 29 */}
              <section>
                <SectionTitle number="29" title="Third-Party Links and Services" />

                <p>
                  Abuad Supply may contain links, integrations or references to
                  third-party services.
                </p>

                <p className="mt-4">
                  We are not responsible for the privacy practices of websites
                  or services that we do not control. You should review the
                  privacy policies applicable to those services.
                </p>
              </section>

              {/* 30 */}
              <section>
                <SectionTitle number="30" title="Business Transfers" />

                <p>
                  If Abuad Supply is involved in a merger, acquisition,
                  restructuring, financing, sale of assets or similar business
                  transaction, personal information may be transferred as part
                  of that transaction where permitted by law.
                </p>
              </section>

              {/* 31 */}
              <section>
                <SectionTitle number="31" title="Legal and Regulatory Disclosure" />

                <p>
                  Abuad Supply may disclose personal information where
                  reasonably necessary to:
                </p>

                <ul className="list-disc pl-6 mt-4 space-y-2">
                  <li>Comply with applicable law.</li>
                  <li>Respond to valid legal processes.</li>
                  <li>Protect users or the public from harm.</li>
                  <li>Investigate fraud or security incidents.</li>
                  <li>Protect Abuad Supply&apos;s legal rights.</li>
                  <li>Enforce our Terms and marketplace policies.</li>
                </ul>
              </section>

              {/* 32 */}
              <section>
                <SectionTitle number="32" title="Analytics and Service Improvement" />

                <p>
                  Abuad Supply may use aggregated or appropriately protected
                  information to understand how customers and vendors use the
                  Platform.
                </p>

                <p className="mt-4">
                  This can help us identify technical problems, understand
                  popular features, improve search and discovery, improve
                  marketplace performance and develop new features.
                </p>
              </section>

              {/* 33 */}
              <section>
                <SectionTitle number="33" title="Automated Decisions and Fraud Systems" />

                <p>
                  Abuad Supply or its service providers may use automated
                  systems or rules to help identify suspicious transactions,
                  protect accounts, detect abuse or improve marketplace
                  operations.
                </p>

                <p className="mt-4">
                  Where applicable law gives you specific rights concerning
                  automated decision-making, those rights will be handled in
                  accordance with the applicable legal requirements.
                </p>
              </section>

              {/* 34 */}
              <section>
                <SectionTitle number="34" title="Changes to This Privacy Policy" />

                <p>
                  We may update this Privacy Policy from time to time to reflect
                  changes in our services, technology, business practices,
                  security measures or legal requirements.
                </p>

                <p className="mt-4">
                  The updated version will be published on this page with a
                  revised &quot;Last Updated&quot; date.
                </p>

                <p className="mt-4">
                  Where required by law, we will provide additional notice or
                  seek consent for material changes.
                </p>
              </section>

              {/* 35 */}
              <section>
                <SectionTitle number="35" title="Questions and Complaints" />

                <p>
                  If you have a concern about how Abuad Supply handles your
                  personal information, please contact us first so that we can
                  investigate and attempt to resolve the issue.
                </p>

                <p className="mt-4">
                  You may also have the right to raise a complaint with the
                  relevant data-protection authority where applicable.
                </p>
              </section>

              {/* 36 */}
              <section>
                <SectionTitle number="36" title="Contact Us" />

                <div className="mt-5 rounded-2xl bg-emerald-50 border border-emerald-100 p-5">
                  <p className="font-bold text-emerald-950">
                    Abuad Supply
                  </p>

                  <div className="mt-3 space-y-2 text-xs sm:text-sm text-emerald-900">
                    <p>
                      <strong>Privacy Email:</strong>{' '}
                      abuadsupply@gmail.com
                    </p>

                    <p>
                      <strong>Phone:</strong>{' '}
                      0704 166 5118
                    </p>
                  </div>
                </div>

                <p className="mt-5">
                  When contacting us about personal data, please do not include
                  sensitive information unnecessarily. We may ask for
                  information needed to verify your identity before processing
                  certain privacy requests.
                </p>
              </section>

              {/* Final acknowledgement */}
              <section className="border-t border-slate-200 pt-10">
                <div className="rounded-3xl bg-slate-950 text-white p-6 md:p-8">
                  <h2 className="text-xl md:text-2xl font-extrabold">
                    Your privacy matters.
                  </h2>

                  <p className="text-xs sm:text-sm text-slate-300 mt-3 leading-relaxed">
                    Abuad Supply is committed to handling personal information
                    responsibly while providing a convenient marketplace for
                    customers and approved vendors.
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
   Reusable section heading
========================================================= */

const SectionTitle = ({
  number,
  title,
}) => (
  <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-4 pb-2 border-b border-slate-200 flex items-start gap-3">
    <span className="text-emerald-600 shrink-0">{number}.</span>
    <span>{title}</span>
  </h2>
);

/* =========================================================
   Reusable data box
========================================================= */

const DataBox = ({
  title,
  items,
}) => (
  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
    <h3 className="font-bold text-slate-900 text-sm sm:text-base">
      {title}
    </h3>

    <ul className="list-disc pl-5 mt-2 space-y-1.5 text-xs sm:text-sm text-slate-600">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  </div>
);

export default PrivacyPolicy;