const React = require('react');
const { Section, Row, Column, Text, Img, Link, Hr } = require('@react-email/components');
const AbuadEmailLayout = require('../components/AbuadEmailLayout.jsx');

const AdminOrderNotificationEmail = ({ order }) => {
  if (!order || !order._id || order.summary?.subtotal == null) {
    throw new Error('AdminOrderNotificationEmail: Missing required order object fields');
  }

  const {
    items,
    customerName,
    customerEmail,
    customerPhone,
    summary,
    subOrders,
    subOrdersCount,
    adminOrderLink,
    shippingAddress,
  } = order;

  const paymentBadge = order.isPaid
    ? { label: '✅ Paid', color: '#00B074' }
    : { label: '⏳ Awaiting Payment', color: '#f59e0b' };

  return (
    <AbuadEmailLayout title="New Order Received" previewText={`New order from ${customerName} — ₦${Number(summary.total).toLocaleString()}`}>
      <Section className="px-4 pb-2">
        <Text className="text-base mb-2 text-slate-700">
          A new order has been placed on the platform.
        </Text>
      </Section>

      {/* ── Customer Information ──────────────────────────────────── */}
      <Section className="px-4 mb-6">
        <Text className="text-xs font-bold uppercase tracking-wider text-slate-400 m-0 mb-3">Customer Information</Text>
        <Section className="w-full border border-solid border-slate-100 rounded-xl overflow-hidden shadow-sm">
          <Row className="border-b border-solid border-slate-100 p-4">
            <Column className="w-1/3"><Text className="m-0 text-sm font-semibold text-slate-500">Name</Text></Column>
            <Column className="text-right"><Text className="m-0 text-sm text-slate-800">{customerName}</Text></Column>
          </Row>
          <Row className="border-b border-solid border-slate-100 p-4 bg-[#f8fafc]">
            <Column className="w-1/3"><Text className="m-0 text-sm font-semibold text-slate-500">Email</Text></Column>
            <Column className="text-right"><Text className="m-0 text-sm text-slate-800">{customerEmail || '—'}</Text></Column>
          </Row>
          <Row className="border-b border-solid border-slate-100 p-4">
            <Column className="w-1/3"><Text className="m-0 text-sm font-semibold text-slate-500">Phone</Text></Column>
            <Column className="text-right"><Text className="m-0 text-sm text-slate-800">{customerPhone || shippingAddress?.phone || '—'}</Text></Column>
          </Row>
          <Row className="p-4 bg-[#f8fafc]">
            <Column className="w-1/3"><Text className="m-0 text-sm font-semibold text-slate-500">Delivery Address</Text></Column>
            <Column className="text-right">
              <Text className="m-0 text-sm text-slate-800">
                {shippingAddress?.deliveryType === 'campus'
                  ? `${shippingAddress.roomNumber || ''}, ${shippingAddress.hostelName || ''} Hostel`
                  : shippingAddress?.deliveryType === 'pickup'
                    ? `Pickup${shippingAddress?.landmark ? ` (${shippingAddress.landmark})` : ''}`
                    : [shippingAddress?.address, shippingAddress?.city, shippingAddress?.state].filter(Boolean).join(', ') || '—'}
              </Text>
            </Column>
          </Row>
        </Section>
      </Section>

      {/* ── Order Summary ─────────────────────────────────────────── */}
      <Section className="px-4 mb-6">
        <Text className="text-xs font-bold uppercase tracking-wider text-slate-400 m-0 mb-3">Order Summary</Text>
        <Section className="w-full border border-solid border-slate-100 rounded-xl overflow-hidden shadow-sm">
          <Row className="border-b border-solid border-slate-100 p-4">
            <Column className="w-1/3"><Text className="m-0 text-sm font-semibold text-slate-500">Order ID</Text></Column>
            <Column className="text-right"><Text className="m-0 text-sm font-mono text-slate-800">#{order.orderNumber || order._id.toString().substring(0, 12)}</Text></Column>
          </Row>
          <Row className="border-b border-solid border-slate-100 p-4 bg-[#f8fafc]">
            <Column className="w-1/3"><Text className="m-0 text-sm font-semibold text-slate-500">Vendors</Text></Column>
            <Column className="text-right"><Text className="m-0 text-sm text-slate-800">{subOrdersCount || 1} vendor(s)</Text></Column>
          </Row>
          <Row className="border-b border-solid border-slate-100 p-4">
            <Column className="w-1/3"><Text className="m-0 text-sm font-semibold text-slate-500">Subtotal</Text></Column>
            <Column className="text-right"><Text className="m-0 text-sm text-slate-800">₦{Number(summary.subtotal).toLocaleString()}</Text></Column>
          </Row>
          <Row className="border-b border-solid border-slate-100 p-4 bg-[#f8fafc]">
            <Column className="w-1/3"><Text className="m-0 text-sm font-semibold text-slate-500">Shipping</Text></Column>
            <Column className="text-right"><Text className="m-0 text-sm text-slate-800">₦{Number(summary.deliveryFee).toLocaleString()}</Text></Column>
          </Row>
          <Row className="border-b border-solid border-slate-100 p-4">
            <Column className="w-1/3"><Text className="m-0 text-base font-bold text-slate-700">Total</Text></Column>
            <Column className="text-right"><Text className="m-0 text-base font-bold" style={{ color: '#00B074' }}>₦{Number(summary.total).toLocaleString()}</Text></Column>
          </Row>
          <Row className="p-4 bg-[#f8fafc]">
            <Column className="w-1/3"><Text className="m-0 text-sm font-semibold text-slate-500">Payment</Text></Column>
            <Column className="text-right">
              <Text className="m-0 text-sm font-semibold" style={{ color: paymentBadge.color }}>
                {paymentBadge.label} ({summary.paymentMethod})
              </Text>
            </Column>
          </Row>
        </Section>
      </Section>

      {/* ── Products by Vendor ────────────────────────────────────── */}
      <Section className="px-4 mb-8">
        <Text className="text-xs font-bold uppercase tracking-wider text-slate-400 m-0 mb-3">Products Ordered</Text>

        {subOrders && subOrders.length > 0 ? (
          subOrders.map((sub, sIdx) => (
            <Section key={sIdx} className="mb-4 border border-solid border-slate-100 rounded-xl overflow-hidden shadow-sm">
              {/* Vendor header */}
              <Row className="bg-[#f0fdf8] p-3 border-b border-solid border-slate-100">
                <Column>
                  <Text className="m-0 text-sm font-bold" style={{ color: '#00B074' }}>
                    🏪 {sub.vendorName || 'Unknown Vendor'}
                  </Text>
                  {sub.vendorEmail && (
                    <Text className="m-0 text-xs text-slate-400">{sub.vendorEmail}</Text>
                  )}
                </Column>
                <Column className="text-right">
                  <Text className="m-0 text-sm font-semibold text-slate-700">
                    ₦{Number(sub.subtotal || 0).toLocaleString()}
                  </Text>
                </Column>
              </Row>

              {/* Items */}
              {(sub.items || []).map((item, iIdx) => (
                <Row key={iIdx} className="p-3 border-b border-solid border-slate-50">
                  <Column className="w-[56px] align-top pr-3">
                    {item.image ? (
                      <Img src={item.image} alt={item.name} width="56" height="56" className="rounded-lg object-cover" />
                    ) : (
                      <Section style={{ width: 56, height: 56, background: '#f1f5f9', borderRadius: 8, textAlign: 'center', lineHeight: '56px' }}>
                        <Text className="text-[10px] text-slate-400 m-0">No img</Text>
                      </Section>
                    )}
                  </Column>
                  <Column className="align-top py-1">
                    <Text className="m-0 text-sm font-medium text-slate-700 mb-1">{item.name}</Text>
                    <Text className="m-0 text-xs text-slate-400">Qty: {item.quantity}</Text>
                  </Column>
                  <Column className="text-right align-top py-1 w-[90px]">
                    <Text className="m-0 text-sm font-semibold text-slate-800">₦{Number(item.price).toLocaleString()}</Text>
                  </Column>
                </Row>
              ))}
            </Section>
          ))
        ) : (
          /* Fallback: flat items list when no subOrders on the mapped object */
          (items || []).map((item, idx) => (
            <Row key={idx} className="py-3 border-b border-solid border-slate-100">
              <Column className="w-[56px] align-top pr-3">
                {item.image ? (
                  <Img src={item.image} alt={item.name} width="56" height="56" className="rounded-lg object-cover" />
                ) : (
                  <Section style={{ width: 56, height: 56, background: '#f1f5f9', borderRadius: 8, textAlign: 'center', lineHeight: '56px' }}>
                    <Text className="text-[10px] text-slate-400 m-0">No img</Text>
                  </Section>
                )}
              </Column>
              <Column className="align-top py-1">
                <Text className="m-0 text-sm font-medium text-slate-700 mb-1">{item.name}</Text>
                <Text className="m-0 text-xs text-slate-400">Qty: {item.quantity} — {item.vendorName || 'Unknown vendor'}</Text>
              </Column>
              <Column className="text-right align-top py-1 w-[90px]">
                <Text className="m-0 text-sm font-semibold text-slate-800">₦{Number(item.price).toLocaleString()}</Text>
              </Column>
            </Row>
          ))
        )}
      </Section>

      {/* ── CTA ───────────────────────────────────────────────────── */}
      <Section className="px-4 text-center mb-4">
        <Link
          href={adminOrderLink}
          className="inline-block bg-[#00B074] text-white font-bold px-8 py-3 rounded-lg text-sm no-underline shadow-sm"
        >
          View Order in Admin Panel →
        </Link>
      </Section>
    </AbuadEmailLayout>
  );
};

AdminOrderNotificationEmail.PreviewProps = {
  order: {
    _id: '64b1f3c5e4b0a1d2c3e4f5g6',
    orderNumber: 'ORD-202509-000001',
    customerName: 'Jane Doe',
    customerEmail: 'jane@example.com',
    customerPhone: '08012345678',
    subOrdersCount: 2,
    adminOrderLink: 'https://admin.abuadsupply.com/orders/64b1f3c5e4b0a1d2c3e4f5g6',
    isPaid: true,
    shippingAddress: {
      deliveryType: 'delivery',
      address: '12 Victoria Island Road',
      city: 'Lagos',
      state: 'Lagos',
      phone: '08012345678',
    },
    summary: {
      subtotal: 15500,
      deliveryFee: 3500,
      total: 19000,
      paymentMethod: 'paystack',
    },
    subOrders: [
      {
        vendorName: 'Lagos Groceries Store',
        vendorEmail: 'vendor@example.com',
        subtotal: 13750,
        items: [
          { name: 'Indomie Noodles (Carton)', quantity: 1, price: 12000, image: 'https://via.placeholder.com/56' },
          { name: 'Coca-Cola 50cl', quantity: 2, price: 1750, image: 'https://via.placeholder.com/56' },
        ],
      },
    ],
    items: [],
  },
};

module.exports = AdminOrderNotificationEmail;