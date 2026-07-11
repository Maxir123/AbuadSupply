const http = require('http');

const API_URL = 'http://localhost:8000';

async function runTest() {
  try {
    const email = 'abuadstudent@gmail.com';
    console.log(`1. Registering user ${email}...`);
    
    const regData = JSON.stringify({ name: "Abuad Student", email, password: 'password' });
    
    const regRes = await new Promise((resolve, reject) => {
      const req = http.request(`${API_URL}/api/users/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': regData.length
        }
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ statusCode: res.statusCode, data: JSON.parse(data), headers: res.headers }));
      });
      req.on('error', reject);
      req.write(regData);
      req.end();
    });

    console.log(`Registration status: ${regRes.statusCode}`);
    if (regRes.statusCode !== 201 && regRes.statusCode !== 200) {
      console.log('Registration failed (maybe user already exists?), trying login directly...');
    }

    console.log(`2. Logging in as ${email}...`);
    
    const loginData = JSON.stringify({ email, password: 'password' });
    
    const loginRes = await new Promise((resolve, reject) => {
      const req = http.request(`${API_URL}/api/users/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': loginData.length
        }
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ statusCode: res.statusCode, data, headers: res.headers }));
      });
      req.on('error', reject);
      req.write(loginData);
      req.end();
    });

    if (loginRes.statusCode !== 200 && loginRes.statusCode !== 201) {
      console.log(`Login failed with status ${loginRes.statusCode}:`, loginRes.data);
      return;
    }
    
    console.log('Login successful!');
    const cookies = loginRes.headers['set-cookie'];

    // 2. Fetch products
    console.log('3. Fetching products...');
    const prodRes = await new Promise((resolve, reject) => {
      const req = http.request(`${API_URL}/api/products`, { method: 'GET' }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ statusCode: res.statusCode, data: JSON.parse(data) }));
      });
      req.on('error', reject);
      req.end();
    });

    const products = prodRes.data.products;
    if (!products || products.length < 2) {
      console.log('Not enough products found.');
      return;
    }

    let item1 = products[0];
    let item2 = products.find(p => p.vendorId !== item1.vendorId) || products[1];

    console.log(`Selected Product 1: ${item1.name} (Vendor: ${item1.vendorId})`);
    console.log(`Selected Product 2: ${item2.name} (Vendor: ${item2.vendorId})`);

    // 3. Place Order
    console.log('4. Placing parent order with 2 items...');
    const orderData = JSON.stringify({
      items: [
        { productId: item1._id, vendorId: item1.vendorId, quantity: 1, price: item1.price },
        { productId: item2._id, vendorId: item2.vendorId, quantity: 1, price: item2.price }
      ],
      shippingAddress: {
        deliveryType: 'campus',
        hostelName: 'Afe Babalola',
        roomNumber: '101',
        phoneNumber: '08012345678'
      },
      paymentMethod: 'Cash on Delivery',
      isPaid: false
    });

    const orderRes = await new Promise((resolve, reject) => {
      const req = http.request(`${API_URL}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': orderData.length,
          'Cookie': cookies ? cookies.join('; ') : ''
        }
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ statusCode: res.statusCode, data: JSON.parse(data) }));
      });
      req.on('error', reject);
      req.write(orderData);
      req.end();
    });

    console.log(`Order status: ${orderRes.statusCode}`);
    console.log('Order response:');
    console.log(JSON.stringify(orderRes.data, null, 2));

  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

runTest();
