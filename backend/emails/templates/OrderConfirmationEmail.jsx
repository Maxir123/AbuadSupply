const React = require('react');
const { Section, Row, Column, Text, Img, Hr, Link } = require('@react-email/components');
const AbuadEmailLayout = require('../components/AbuadEmailLayout.jsx');

const OrderConfirmationEmail = ({ order }) => {
  if (!order || !order._id || order.summary?.subtotal == null) {
    throw new Error('OrderConfirmationEmail: Missing required order object fields');
  }

  const { items, shippingAddress, summary, customerName } = order;
  const frontendUrl = process.env.FRONTEND_URL || 'https://www.abuadsupply.com';

  const paymentMethodMap = { cod: 'Pay on Delivery', paystack: 'Paystack', stripe: 'Stripe', wallet: 'Wallet' };
  const paymentMethodFormatted = paymentMethodMap[summary?.paymentMethod] || summary?.paymentMethod || 'Unknown';
  const estimatedDateFormatted = summary?.estimatedDate 
    ? new Date(summary.estimatedDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
    : '1 – 5 business days';

  return (
    <AbuadEmailLayout title="Order Confirmed" previewText={`Your ABUADSupply order #${order._id} is confirmed!`}>
      
      <Section className="px-4 pb-4">
        <Text className="text-xl font-bold mb-2 text-slate-800">Hi {customerName},</Text>
        <Text className="text-sm mb-6 text-slate-500">
          Thank you for shopping on AbuadSupply! Your order <strong className="text-slate-800">#{order._id}</strong> has been confirmed.
        </Text>

        {/* NEW VISUAL ORDER TRACKER */}
        <Section className="w-full my-8 p-6 bg-white border border-solid border-slate-100 rounded-xl shadow-sm">
          <Text className="text-sm font-bold text-slate-700 mb-6 text-center uppercase tracking-wider">Order Status</Text>
          <Row className="w-full">
            {/* Step 1: Placed */}
            <Column className="text-center w-1/4">
              <div className="w-10 h-10 mx-auto rounded-full bg-[#00B074] flex items-center justify-center">
                <Text className="text-white text-lg m-0 font-bold">✓</Text>
              </div>
              <Text className="text-xs font-semibold text-slate-700 mt-3 m-0">Placed</Text>
            </Column>
            {/* Step 2: Confirmed */}
            <Column className="text-center w-1/4">
              <div className="w-10 h-10 mx-auto rounded-full bg-[#00B074] flex items-center justify-center">
                <Text className="text-white text-lg m-0 font-bold">✓</Text>
              </div>
              <Text className="text-xs font-semibold text-slate-700 mt-3 m-0">Confirmed</Text>
            </Column>
            {/* Step 3: Shipped */}
            <Column className="text-center w-1/4">
              <div className="w-10 h-10 mx-auto rounded-full bg-slate-50 border-2 border-solid border-slate-200 flex items-center justify-center">
                <Text className="text-slate-400 text-sm m-0 font-bold">3</Text>
              </div>
              <Text className="text-xs text-slate-400 mt-3 m-0">Shipped</Text>
            </Column>
            {/* Step 4: Delivered */}
            <Column className="text-center w-1/4">
              <div className="w-10 h-10 mx-auto rounded-full bg-slate-50 border-2 border-solid border-slate-200 flex items-center justify-center">
                <Text className="text-slate-400 text-sm m-0 font-bold">4</Text>
              </div>
              <Text className="text-xs text-slate-400 mt-3 m-0">Delivered</Text>
            </Column>
          </Row>
        </Section>
      </Section>

      <Section className="px-4">
        {/* Clean, light delivery info block */}
        <Section className="w-full bg-[#f8fafc] rounded-xl p-6 mb-8">
          <Row>
            <Column className="w-1/2 align-top pr-4">
              <Text className="text-[11px] text-slate-400 font-bold uppercase m-0 mb-1 tracking-wider">Delivery Method</Text>
              <Text className="text-sm m-0 mb-4 font-medium text-slate-700 capitalize">{shippingAddress?.deliveryType || 'Standard'}</Text>
              
              <Text className="text-[11px] text-slate-400 font-bold uppercase m-0 mb-1 tracking-wider">Estimated Delivery</Text>
              <Text className="text-sm m-0 font-medium text-slate-700">{estimatedDateFormatted}</Text>
            </Column>
            <Column className="w-1/2 align-top pl-4">
              <Text className="text-[11px] text-slate-400 font-bold uppercase m-0 mb-1 tracking-wider">Address</Text>
              <Text className="text-sm m-0 font-medium text-slate-700">
                {shippingAddress?.deliveryType === 'campus' 
                  ? `${shippingAddress.roomNumber}, ${shippingAddress.hostelName} Hostel` 
                  : [shippingAddress?.address, shippingAddress?.city, shippingAddress?.state].filter(Boolean).join(', ') || 'N/A'}
              </Text>
            </Column>
          </Row>
        </Section>

        {/* Order Summary with pure white background */}
        <Section className="w-full mb-8">
          <Text className="text-lg font-bold m-0 mb-4 text-slate-800">Order Summary</Text>
          
          {items && items.map((item, idx) => (
            <Row key={item.productId || idx} className="py-4 border-b border-solid border-slate-100">
              <Column className="w-[72px] align-top pr-4">
                {item.image ? (
                  <Img src={item.image} alt={item.name} width="72" height="72" className="rounded-lg object-cover" />
                ) : (
                  <div className="w-[72px] h-[72px] bg-slate-50 rounded-lg flex items-center justify-center">
                    <Text className="text-[10px] text-slate-400">No Image</Text>
                  </div>
                )}
              </Column>
              <Column className="align-top py-2">
                <Text className="text-sm m-0 font-medium text-slate-700 leading-tight mb-2">{item.name}</Text>
                <Text className="text-xs text-slate-500 m-0">Qty: {item.quantity}</Text>
              </Column>
              <Column className="align-top text-right py-2 w-[100px]">
                <Text className="text-sm font-semibold text-slate-800 m-0">₦{Number(item.price).toLocaleString()}</Text>
              </Column>
            </Row>
          ))}

          {/* Totals Section */}
          <Section className="pt-6">
            <Row className="mb-2">
              <Column><Text className="m-0 text-sm text-slate-500">Subtotal</Text></Column>
              <Column className="text-right"><Text className="m-0 text-sm text-slate-700">₦{Number(summary.subtotal).toLocaleString()}</Text></Column>
            </Row>
            <Row className="mb-2">
              <Column><Text className="m-0 text-sm text-slate-500">Delivery Fee</Text></Column>
              <Column className="text-right"><Text className="m-0 text-sm text-slate-700">₦{Number(summary.deliveryFee).toLocaleString()}</Text></Column>
            </Row>
            <Row className="mt-4 pt-4 border-t border-solid border-slate-100">
              <Column><Text className="m-0 text-base text-slate-800 font-bold">Total</Text></Column>
              <Column className="text-right"><Text className="m-0 text-lg text-[#00B074] font-bold">₦{Number(summary.total).toLocaleString()}</Text></Column>
            </Row>
          </Section>
        </Section>
      </Section>

      <Section className="px-4 text-center">
        <Link
          href={`${frontendUrl}/user/orders/${order._id}`}
          className="bg-[#00B074] text-white font-bold py-3 px-8 rounded-lg text-sm no-underline inline-block mr-4"
        >
          Track Order
        </Link>
      </Section>
    </AbuadEmailLayout>
  );
};

OrderConfirmationEmail.PreviewProps = {
  order: {
    _id: "64b1f3c5e4b0a1d2c3e4f5g6",
    customerName: "Jane Doe",
    shippingAddress: {
      deliveryType: "delivery",
      address: "12 Allen Avenue, Ikeja",
      city: "Ikeja",
      state: "Lagos"
    },
    summary: {
      subtotal: 15500,
      deliveryFee: 3500,
      total: 19000,
      paymentMethod: "paystack",
      estimatedDate: new Date().toISOString()
    },
    items: [
      {
        name: "Indomie Noodles (Carton)",
        quantity: 1,
        price: 12000,
        image: "https://via.placeholder.com/150",
        vendorName: "Lagos Groceries Store"
      },
      {
        name: "Coca-Cola 50cl",
        quantity: 2,
        price: 1750,
        image: "https://via.placeholder.com/150",
        vendorName: "Lagos Groceries Store"
      }
    ]
  }
};

module.exports = OrderConfirmationEmail;