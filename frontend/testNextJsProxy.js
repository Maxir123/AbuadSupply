const axios = require('axios');

async function testProxy() {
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
    console.log("Login OK, got cookie:", vendorToken.substring(0, 40) + "...");

    console.log("Fetching profile via Next.js proxy with cookie...");
    const profileRes = await axios.get('http://localhost:3000/api/vendors/profile', {
      headers: {
        Cookie: vendorToken
      }
    });
    console.log("Profile successful:", profileRes.data.vendor.name);

  } catch (error) {
    if (error.response) {
      console.error('Request failed with status:', error.response.status);
      console.error('Response data:', error.response.data);
    } else {
      console.error('Request failed:', error.message);
    }
  }
}

testProxy();
