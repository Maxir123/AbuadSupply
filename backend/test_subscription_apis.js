const http = require('http');

const endpoints = [
  "/api/admin/subscription-plans",
  "/api/admin/vendor-subscriptions?limit=100",
  "/api/admin/subscription-analytics",
  "/api/admin/subscription-stats"
];

const reqOpt = {
  hostname: 'localhost',
  port: 8000,
  method: 'GET',
};

async function testEndpoints() {
  for (let path of endpoints) {
    await new Promise((resolve) => {
      const req = http.request({ ...reqOpt, path }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          console.log(`[${res.statusCode}] ${path}`);
          if (res.statusCode >= 400) {
            console.log(`Error Response: ${data}`);
          }
          resolve();
        });
      });
      req.on('error', (err) => {
        console.error(`Request failed for ${path}: ${err.message}`);
        resolve();
      });
      req.end();
    });
  }
}

testEndpoints();
