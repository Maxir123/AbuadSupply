const React = require('react');
const { Section, Row, Column, Text, Img, Hr } = require('@react-email/components');
const AbuadEmailLayout = require('../components/AbuadEmailLayout.js');

const OrderConfirmationEmail = ({ order }) => {
  // Guard clause for essential order properties
  if (!order || !order._id || order.summary?.subtotal == null) {
    throw new Error('OrderConfirmationEmail: Missing required order object fields');
  }

  const { items, shippingAddress, summary, customerName } = order;

  // Resolve payment method safely
  const paymentMethodMap = {
    cod: 'Pay on Delivery',
    paystack: 'Paystack Checkout',
    stripe: 'Stripe',
    wallet: 'Wallet Balance'
  };
  const rawMethod = summary?.paymentMethod || 'Unknown';
  const paymentMethodFormatted = paymentMethodMap[rawMethod] || rawMethod;

  // Resolve delivery date format
  const estimatedDateFormatted = summary?.estimatedDate 
    ? new Date(summary.estimatedDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
    : 'Pending Delivery Schedule';

  return (
    <AbuadEmailLayout title="Order Confirmed" previewText={`Your ABUADSupply order #${order._id} has been confirmed!`}>
      
      {/* 1. GREETING & STATUS */}
      <Section className="px-4 pb-6">
        <Text className="text-base font-bold mb-2">Hi {customerName},</Text>
        <Text className="text-sm mb-6 text-gray-600">
          Thank you for shopping on AbuadSupply! Your order <strong className="text-gray-800">#{order._id}</strong> has been confirmed successfully.
        </Text>

        {/* Progress Stepper */}
        <Section className="w-full bg-gray-50 rounded-lg p-4 border border-solid border-gray-200">
          <Row>
            {/* Step 1: Placed */}
            <Column className="text-center w-1/5 align-top">
              <div className="w-6 h-6 mx-auto rounded-full bg-green-500 text-white text-xs leading-6 text-center">✓</div>
              <Text className="text-[11px] font-semibold text-gray-800 mt-2">Order<br/>Placed</Text>
            </Column>
            {/* Step 2: Confirmed */}
            <Column className="text-center w-1/5 align-top">
              <div className="w-6 h-6 mx-auto rounded-full bg-green-500 text-white text-xs leading-6 text-center">✓</div>
              <Text className="text-[11px] font-semibold text-gray-800 mt-2">Confirmed</Text>
            </Column>
            {/* Step 3: Processing */}
            <Column className="text-center w-1/5 align-top">
              <div className="w-6 h-6 mx-auto rounded-full bg-gray-300 text-transparent text-xs leading-6 text-center">✓</div>
              <Text className="text-[11px] text-gray-500 mt-2">Processing</Text>
            </Column>
            {/* Step 4: Shipped/Out */}
            <Column className="text-center w-1/5 align-top">
              <div className="w-6 h-6 mx-auto rounded-full bg-gray-300 text-transparent text-xs leading-6 text-center">✓</div>
              <Text className="text-[11px] text-gray-500 mt-2">Shipped</Text>
            </Column>
            {/* Step 5: Delivered */}
            <Column className="text-center w-1/5 align-top">
              <div className="w-6 h-6 mx-auto rounded-full bg-gray-300 text-transparent text-xs leading-6 text-center">✓</div>
              <Text className="text-[11px] text-gray-500 mt-2">Delivered</Text>
            </Column>
          </Row>
        </Section>
      </Section>

      {/* 2. INFORMATION & TABLES */}
      <Section className="px-4">
        
        {/* Policies Notes */}
        <Section className="mb-6">
          <Text className="font-bold text-sm mb-2 text-gray-800">Please note:</Text>
          <ul className="text-[13px] text-gray-600 pl-4 m-0">
            <li className="mb-1">Ensure your mobile phone is reachable on the delivery day.</li>
            {rawMethod === 'cod' && (
              <li className="mb-1 text-orange-600">For Pay on Delivery, please have the exact amount ready or ensure your wallet is funded.</li>
            )}
            <li>You can track your order status directly from your dashboard.</li>
          </ul>
        </Section>

        {/* Delivery Info Table */}
        <Section className="w-full border border-solid border-gray-200 rounded-md mb-8">
          <Row>
            {/* Left Column */}
            <Column className="w-1/2 p-4 align-top border-r border-solid border-gray-200">
              <Text className="text-xs text-gray-500 font-bold uppercase m-0 mb-1">Delivery Method</Text>
              <Text className="text-sm m-0 mb-4 font-semibold capitalize">{shippingAddress?.deliveryType || 'Standard'}</Text>
              
              <Text className="text-xs text-gray-500 font-bold uppercase m-0 mb-1">Estimated Delivery</Text>
              <Text className="text-sm m-0 font-semibold">{estimatedDateFormatted}</Text>
            </Column>
            
            {/* Right Column */}
            <Column className="w-1/2 p-4 align-top">
              <Text className="text-xs text-gray-500 font-bold uppercase m-0 mb-1">Recipient</Text>
              <Text className="text-sm m-0 font-semibold">{shippingAddress?.fullName || customerName}</Text>
              <Text className="text-sm m-0 mb-4 font-semibold">{shippingAddress?.phone || 'N/A'}</Text>

              <Text className="text-xs text-gray-500 font-bold uppercase m-0 mb-1">Address</Text>
              <Text className="text-sm m-0 font-semibold">
                {shippingAddress?.deliveryType === 'campus' 
                  ? `${shippingAddress.roomNumber}, ${shippingAddress.hostelName} Hostel` 
                  : shippingAddress?.address || 'N/A'}
              </Text>
            </Column>
          </Row>
        </Section>

        {/* Order Summary Table */}
        <Section className="w-full border border-solid border-gray-200 rounded-md overflow-hidden">
          <div className="bg-gray-50 p-3 border-b border-solid border-gray-200">
            <Text className="text-sm font-bold m-0 text-gray-800">You ordered for:</Text>
          </div>
          
          {items && items.map((item, idx) => (
            <Row key={item.productId || idx} className={`p-4 ${idx !== items.length - 1 ? 'border-b border-solid border-gray-200' : ''}`}>
              <Column className="w-[80px] p-4 align-top">
                {item.image ? (
                  <Img 
                    src={item.image} 
                    alt={item.name} 
                    width="64" 
                    height="64" 
                    className="rounded-md object-cover border border-solid border-gray-200" 
                  />
                ) : (
                  <div className="w-[64px] h-[64px] bg-gray-100 rounded-md border border-solid border-gray-200 flex items-center justify-center">
                    <Text className="text-[10px] text-gray-400">No Image</Text>
                  </div>
                )}
              </Column>
              <Column className="p-4 align-top">
                <Text className="text-sm m-0 font-semibold text-gray-800 leading-tight mb-2">{item.name}</Text>
                <Text className="text-xs text-gray-500 m-0">Qty: {item.quantity}</Text>
              </Column>
              <Column className="p-4 align-top text-right w-[100px]">
                <Text className="text-sm font-bold text-gray-800 m-0">₦{Number(item.price).toLocaleString()}</Text>
              </Column>
            </Row>
          ))}

          <Hr className="border-gray-200 m-0" />
          
          {/* Subtotals */}
          <Section className="p-4 bg-gray-50">
            <Row className="mb-2">
              <Column><Text className="m-0 text-sm text-gray-600">Subtotal:</Text></Column>
              <Column className="text-right"><Text className="m-0 text-sm text-gray-800 font-medium">₦{Number(summary.subtotal).toLocaleString()}</Text></Column>
            </Row>
            <Row className="mb-2">
              <Column><Text className="m-0 text-sm text-gray-600">Delivery Fees:</Text></Column>
              <Column className="text-right"><Text className="m-0 text-sm text-gray-800 font-medium">₦{Number(summary.deliveryFee).toLocaleString()}</Text></Column>
            </Row>
            {summary.discount > 0 && (
              <Row className="mb-2">
                <Column><Text className="m-0 text-sm text-gray-600">Discount:</Text></Column>
                <Column className="text-right"><Text className="m-0 text-sm text-green-600 font-medium">-₦{Number(summary.discount).toLocaleString()}</Text></Column>
              </Row>
            )}
            <Row className="mb-4">
              <Column><Text className="m-0 text-sm text-gray-600 font-bold">Total:</Text></Column>
              <Column className="text-right"><Text className="m-0 text-lg text-gray-800 font-bold">₦{Number(summary.total).toLocaleString()}</Text></Column>
            </Row>
            <Row>
              <Column><Text className="m-0 text-xs text-gray-500 uppercase font-bold">Payment Method:</Text></Column>
              <Column className="text-right"><Text className="m-0 text-sm text-gray-800 font-semibold">{paymentMethodFormatted}</Text></Column>
            </Row>
          </Section>
      </Section>

      {/* 3. ACTIONS */}
      <Section className="px-4 mt-6 mb-8 text-center">
        <Link
          href={`https://abuadsupply.com/user/orders/${order._id}`}
          className="bg-blue-600 text-white font-bold py-3 px-6 rounded-md text-sm no-underline inline-block mr-4"
        >
          Track Order
        </Link>
        <Link
          href="https://abuadsupply.com/"
          className="bg-white text-blue-600 font-bold py-3 px-6 rounded-md text-sm no-underline inline-block border border-solid border-blue-600"
        >
          Continue Shopping
        </Link>
      </Section>
    </AbuadEmailLayout>
  );
};

module.exports = OrderConfirmationEmail;
