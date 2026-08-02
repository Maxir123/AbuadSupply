const React = require('react');
const { Section, Row, Column, Text, Link, Hr } = require('@react-email/components');
const AbuadEmailLayout = require('../components/AbuadEmailLayout.js');

const AdminOrderNotificationEmail = ({ order }) => {
  if (!order || !order._id || order.summary?.subtotal == null) {
    throw new Error('AdminOrderNotificationEmail: Missing required order object fields');
  }

  const { items, customerName, customerEmail, summary, subOrdersCount, adminOrderLink } = order;

  return (
    <AbuadEmailLayout title="New Order Received">
      <Section className="px-4 pb-6">
        <Text className="text-base mb-4 text-gray-700">
          A new order has been placed on the platform.
        </Text>

        <Section className="w-full border border-solid border-gray-200 rounded-md overflow-hidden mb-6">
          <Row className="border-b border-solid border-gray-200 bg-gray-50 p-3">
            <Column className="w-1/3"><Text className="m-0 text-sm font-bold text-gray-500">Order ID</Text></Column>
            <Column><Text className="m-0 text-sm font-mono text-gray-800">{order._id}</Text></Column>
          </Row>
          <Row className="border-b border-solid border-gray-200 p-3">
            <Column className="w-1/3"><Text className="m-0 text-sm font-bold text-gray-500">Buyer</Text></Column>
            <Column><Text className="m-0 text-sm text-gray-800">{customerName} ({customerEmail || '—'})</Text></Column>
          </Row>
          <Row className="border-b border-solid border-gray-200 bg-gray-50 p-3">
            <Column className="w-1/3"><Text className="m-0 text-sm font-bold text-gray-500">Items</Text></Column>
            <Column><Text className="m-0 text-sm text-gray-800">{items?.length || 0} item(s) across {subOrdersCount || 1} vendor(s)</Text></Column>
          </Row>
          <Row className="border-b border-solid border-gray-200 p-3">
            <Column className="w-1/3"><Text className="m-0 text-sm font-bold text-gray-500">Subtotal</Text></Column>
            <Column><Text className="m-0 text-sm text-gray-800">₦{Number(summary.subtotal).toLocaleString()}</Text></Column>
          </Row>
          <Row className="border-b border-solid border-gray-200 bg-gray-50 p-3">
            <Column className="w-1/3"><Text className="m-0 text-sm font-bold text-gray-500">Shipping</Text></Column>
            <Column><Text className="m-0 text-sm text-gray-800">₦{Number(summary.deliveryFee).toLocaleString()}</Text></Column>
          </Row>
          <Row className="border-b border-solid border-gray-200 p-3">
            <Column className="w-1/3"><Text className="m-0 text-sm font-bold text-gray-500">Total</Text></Column>
            <Column><Text className="m-0 text-base font-bold text-green-600">₦{Number(summary.total).toLocaleString()}</Text></Column>
          </Row>
          <Row className="bg-gray-50 p-3">
            <Column className="w-1/3"><Text className="m-0 text-sm font-bold text-gray-500">Payment</Text></Column>
            <Column><Text className="m-0 text-sm text-gray-800">{order.isPaid ? '✅ Paid' : '⏳ Awaiting payment'} ({summary.paymentMethod})</Text></Column>
          </Row>
        </Section>

        <Section className="text-center">
          <Link 
            href={adminOrderLink} 
            className="inline-block bg-green-600 text-white font-bold px-6 py-3 rounded-md text-sm no-underline"
          >
            View Order in Admin →
          </Link>
        </Section>
      </Section>
    </AbuadEmailLayout>
  );
};

module.exports = AdminOrderNotificationEmail;
