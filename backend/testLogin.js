const axios = require('axios');

async function testLogin() {
  try {
    const response = await axios.post('http://localhost:8000/api/admin/login', {
      email: 'admin@abuadsupply.com',
      password: 'SecureAdminPass2026!'
    });
    console.log('Login successful:', response.data);
  } catch (error) {
    if (error.response) {
      console.error('Login failed with status:', error.response.status);
      console.error('Response data:', error.response.data);
    } else {
      console.error('Request failed:', error.message);
    }
  }
}

testLogin();
