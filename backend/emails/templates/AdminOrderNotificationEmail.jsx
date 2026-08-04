const React = require('react');
const { Section, Row, Column, Text, Link } = require('@react-email/components');
const AbuadEmailLayout = require('../components/AbuadEmailLayout.jsx');

const AdminOrderNotificationEmail = ({ order }) => {
  if (!order || !order._id || order.summary?.subtotal == null) {
    throw new Error('AdminOrderNotificationEmail: Missing required order object fields');
  }

  const { items, customerName, customerEmail, summary, subOrdersCount, adminOrderLink } = order;

  return (
    <AbuadEmailLayout title="New Order Received">
      <Section className="px-4 pb-6">
        <Text className="text-base mb-6 text-slate-700">
          A new order has been placed on the platform.
        </Text>

        {/* Clean, light section for order details */}
        <Section className="w-full border border-solid border-slate-100 rounded-xl overflow-hidden mb-8 shadow-sm">
          <Row className="border-b border-solid border-slate-100 p-4">
            <Column className="w-1/3"><Text className="m-0 text-sm font-semibold text-slate-500">Order ID</Text></Column>
            <Column className="text-right"><Text className="m-0 text-sm font-mono text-slate-800">{order._id}</Text></Column>
          </Row>
          <Row className="border-b border-solid border-slate-100 p-4">
            <Column className="w-1/3"><Text className="m-0 text-sm font-semibold text-slate-500">Buyer</Text></Column>
            <Column className="text-right"><Text className="m-0 text-sm text-slate-800">{customerName} ({customerEmail || '—'})</Text></Column>
          </Row>
          <Row className="border-b border-solid border-slate-100 p-4 bg-[#f8fafc]">
            <Column className="w-1/3"><Text className="m-0 text-sm font-semibold text-slate-500">Items</Text></Column>
            <Column className="text-right"><Text className="m-0 text-sm text-slate-800">{items?.length || 0} item(s) across {subOrdersCount || 1} vendor(s)</Text></Column>
          </Row>
          <Row className="border-b border-solid border-slate-100 p-4">
            <Column className="w-1/3"><Text className="m-0 text-sm font-semibold text-slate-500">Subtotal</Text></Column>
            <Column className="text-right"><Text className="m-0 text-sm text-slate-800">₦{Number(summary.subtotal).toLocaleString()}</Text></Column>
          </Row>
          <Row className="border-b border-solid border-slate-100 p-4">
            <Column className="w-1/3"><Text className="m-0 text-sm font-semibold text-slate-500">Shipping</Text></Column>
            <Column className="text-right"><Text className="m-0 text-sm text-slate-800">₦{Number(summary.deliveryFee).toLocaleString()}</Text></Column>
          </Row>
          <Row className="border-b border-solid border-slate-100 p-4 bg-[#f8fafc]">
            <Column className="w-1/3"><Text className="m-0 text-sm font-semibold text-slate-500">Total</Text></Column>
            <Column className="text-right"><Text className="m-0 text-base font-bold text-[#00B074]">₦{Number(summary.total).toLocaleString()}</Text></Column>
          </Row>
          <Row className="p-4">
            <Column className="w-1/3"><Text className="m-0 text-sm font-semibold text-slate-500">Payment</Text></Column>
            <Column className="text-right"><Text className="m-0 text-sm text-slate-800">{order.isPaid ? '✅ Paid' : '⏳ Awaiting payment'} ({summary.paymentMethod})</Text></Column>
          </Row>
        </Section>

        <Section className="text-center">
          <Link 
            href={adminOrderLink} 
            className="inline-block bg-[#00B074] text-white font-bold px-8 py-3 rounded-lg text-sm no-underline shadow-sm"
          >
            View Order in Admin →
          </Link>
        </Section>
      </Section>
    </AbuadEmailLayout>
  );
};

AdminOrderNotificationEmail.PreviewProps = {
  order: {
    _id: "64b1f3c5e4b0a1d2c3e4f5g6",
    customerName: "Jane Doe",
    customerEmail: "jane@example.com",
    subOrdersCount: 2,
    adminOrderLink: "https://abuad-supply-kappa.vercel.app/admin/orders/64b1f3c5e4b0a1d2c3e4f5g6",
    summary: {
      subtotal: 15500,
      deliveryFee: 1000,
      total: 16500,
      paymentMethod: "paystack"
    },
    items: [
      {
        name: "Indomie Noodles (Carton)",
        quantity: 1,
        price: 12000,
        vendorName: "Campus Groceries"
      },
      {
        name: "Coca-Cola 50cl",
        quantity: 2,
        price: 1750,
        vendorName: "Campus Groceries"
      }
    ]
  }
};

module.exports = AdminOrderNotificationEmail;