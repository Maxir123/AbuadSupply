import React from 'react';
import Head from 'next/head';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

const TermsOfService = () => {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Head>
        <title>Terms of Service | Abuad Supply</title>
        <meta name="description" content="Terms of Service for Abuad Supply" />
      </Head>

      <Header />

      <main className="flex-grow container mx-auto px-4 py-12 md:py-20">
        <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-100 p-8 md:p-12">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">Terms of Service</h1>
          <p className="text-gray-500 mb-8 text-sm">Last Updated: {new Date().toLocaleDateString()}</p>

          <div className="space-y-8 text-gray-700 leading-relaxed">
            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-4 border-b pb-2">1. Agreement to Terms</h2>
              <p>
                By accessing or using Abuad Supply (&quot;the Platform&quot;), you agree to be bound by these Terms of Service. 
                If you disagree with any part of the terms, then you may not access the service.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-4 border-b pb-2">2. Use of Service</h2>
              <p>
                The Platform provides an online marketplace connecting students (Buyers) with campus vendors (Sellers). 
                You agree to use this service only for lawful purposes and in a manner that does not infringe the rights of, 
                restrict or inhibit anyone else&apos;s use of the Platform.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-4 border-b pb-2">3. User Accounts</h2>
              <ul className="list-disc pl-6 mt-4 space-y-2">
                <li>You are responsible for safeguarding the password that you use to access the Service.</li>
                <li>You agree not to disclose your password to any third party.</li>
                <li>You must notify us immediately upon becoming aware of any breach of security or unauthorized use of your account.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-4 border-b pb-2">4. Vendor (Seller) Obligations</h2>
              <p>
                Sellers are solely responsible for the accuracy of their product listings, fulfillment of orders, and 
                providing customer service relating to their products. Abuad Supply acts as an intermediary and is not 
                the seller of record for third-party products.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-4 border-b pb-2">5. Limitation of Liability</h2>
              <p>
                In no event shall Abuad Supply, nor its directors, employees, partners, agents, suppliers, or affiliates, 
                be liable for any indirect, incidental, special, consequential or punitive damages, including without limitation, 
                loss of profits, data, use, goodwill, or other intangible losses, resulting from your access to or use of or 
                inability to access or use the Service.
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default TermsOfService;
