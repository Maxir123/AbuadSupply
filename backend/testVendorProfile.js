const axios = require('axios');

async function testProfile() {
  try {
    // 1. Login
    console.log("Logging in...");
    const loginRes = await axios.post('http://localhost:8000/api/vendors/login', {
      email: 'vendor@abuadsupply.com',
      password: 'VendorPassword123!'
    });
    console.log("Login OK");

    // Extract cookie
    const cookies = loginRes.headers['set-cookie'];
    if (!cookies) {
      console.error("No cookie returned!");
      return;
    }
    const vendorToken = cookies.find(c => c.startsWith('vendor_token='));

    // 2. Fetch profile
    console.log("Fetching profile with cookie...");
    const profileRes = await axios.get('http://localhost:8000/api/vendors/profile', {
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

testProfile();
