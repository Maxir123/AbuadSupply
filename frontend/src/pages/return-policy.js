import React from 'react';
import Head from 'next/head';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';

const ReturnPolicy = () => {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Head>
        <title>Return Policy | Abuad Supply</title>
        <meta name="description" content="Return and No-Refund Policy for Abuad Supply" />
      </Head>

      <Navbar />

      <main className="flex-grow container mx-auto px-4 py-12 md:py-20">
        <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-100 p-8 md:p-12">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">Return & No-Refund Policy</h1>
          <p className="text-gray-500 mb-8 text-sm">Last Updated: {new Date().toLocaleDateString()}</p>

          <div className="space-y-8 text-gray-700 leading-relaxed">
            
            <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-r-lg">
              <h2 className="text-lg font-bold text-red-800 mb-2">1. All Sales Are Final</h2>
              <p className="text-red-700">
                At Abuad Supply, we act as a marketplace connecting campus vendors with students. 
                Because of the fast-paced nature of our campus delivery system, <strong>all sales are considered final and refunds are not available</strong> once an order is placed and accepted by a vendor.
              </p>
            </div>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-4 border-b pb-2">2. Order Cancellations</h2>
              <p>
                Once an order is confirmed and the payment is processed, it cannot be canceled by the buyer. 
                Please review your cart carefully before completing the checkout process.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-4 border-b pb-2">3. Damaged or Incorrect Items</h2>
              <p>
                While we do not offer refunds, we want to ensure you get exactly what you ordered. 
                If you receive a product that is severely damaged or completely different from what was described:
              </p>
              <ul className="list-disc pl-6 mt-4 space-y-2">
                <li>You must refuse the delivery at the point of drop-off and notify the delivery personnel immediately.</li>
                <li>Alternatively, if discovered shortly after delivery, you must contact our Support team within <strong>1 hour</strong> of receiving the item.</li>
                <li>We will mediate with the vendor to arrange for a <strong>replacement</strong> of the same item.</li>
              </ul>
              <p className="mt-4 italic text-sm text-gray-500">
                Note: We do not guarantee replacements for issues reported long after the delivery has been completed.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-4 border-b pb-2">4. Vendor Disputes</h2>
              <p>
                Abuad Supply holds payments in escrow until delivery is confirmed. If you encounter a severe issue with a vendor (e.g., non-delivery), 
                you can open a dispute through your Order Dashboard. We will investigate the dispute and, in extreme circumstances where the vendor is found to be fraudulent, 
                we may process a reversal at our sole discretion.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-4 border-b pb-2">5. Contact Support</h2>
              <p>
                If you need assistance regarding an ongoing order, please contact our support team:
              </p>
              <div className="mt-4 bg-green-50 p-4 rounded-lg border border-green-100 text-green-900">
                <p><strong>Email:</strong> abuadsupply@gmail.com</p>
                <p><strong>Phone:</strong> 0704 166 5118</p>
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ReturnPolicy;
