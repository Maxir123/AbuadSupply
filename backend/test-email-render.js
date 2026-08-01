const path = require('path');
const { compileEmail } = require('./utils/renderEmail');

async function test() {
  try {
    const dummyOrder = {
      _id: 'TEST-12345',
      subtotal: 10000,
      customerName: 'Max Business',
      summary: {
        subtotal: 10000,
        deliveryFee: 500,
        discount: 0,
        total: 10500,
        paymentMethod: 'cod',
        estimatedDate: new Date()
      },
      shippingAddress: {
        fullName: 'Max Business',
        phone: '0800000000',
        deliveryType: 'campus',
        hostelName: 'Afe Babalola',
        roomNumber: '101'
      },
      items: [
        {
          productId: 'prod1',
          name: 'Indomie Chicken',
          quantity: 2,
          price: 5000,
          image: 'https://via.placeholder.com/64'
        }
      ]
    };

    const templatePath = path.resolve(__dirname, 'emails/templates/OrderConfirmationEmail.js');
    const html = await compileEmail(templatePath, { order: dummyOrder });
    console.log("SUCCESS! HTML length:", html.length);
    console.log(html.substring(0, 300) + "...");
  } catch (err) {
    console.error("FAILED TO COMPILE:", err);
  }
}

test();
