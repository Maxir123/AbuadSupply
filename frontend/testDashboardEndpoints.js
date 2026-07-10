const axios = require('axios');

async function testEndpoints() {
  try {
    console.log("Logging in via Next.js proxy on localhost:3000...");
    const loginRes = await axios.post('http://localhost:3000/api/vendors/login', {
      email: 'vendor@abuadsupply.com',
      password: 'VendorPassword123!'
    });
    
    const cookies = loginRes.headers['set-cookie'];
    if (!cookies) {
      console.error("No cookie returned from proxy!");
      return;
    }
    const vendorToken = cookies.find(c => c.startsWith('vendor_token='));
    console.log("Login OK, got cookie.");

    console.log("Fetching sales-analytics via Next.js proxy...");
    try {
      const analyticsRes = await axios.get('http://localhost:3000/api/vendors/sales-analytics', {
        headers: {
          Cookie: vendorToken
        }
      });
      console.log("Analytics successful (unexpected):", analyticsRes.status);
    } catch (err) {
      if (err.response) {
        console.log("Analytics failed as expected with status:", err.response.status);
        console.log("Error data:", err.response.data);
      } else {
        console.error("Request failed without response", err.message);
      }
    }

  } catch (error) {
    console.error('Login Request failed:', error.response ? error.response.data : error.message);
  }
}

testEndpoints();
