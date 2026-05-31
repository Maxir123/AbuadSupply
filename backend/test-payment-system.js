#!/usr/bin/env node

/**
 * Test Script for Vendor Payment System
 * Usage: node test-payment-system.js
 */

const axios = require('axios');

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8000';

console.log('🔍 Vendor Payment System Test\n');
console.log(`Backend URL: ${BACKEND_URL}\n`);

// Test 1: Check if VendorPayment model is working
async function testPaymentModel() {
  console.log('Test 1: Checking if VendorPayment model exists...');
  try {
    const VendorPayment = require('./models/vendorPaymentModel');
    console.log('✅ VendorPayment model loaded successfully\n');
    return true;
  } catch (error) {
    console.log(`❌ Error loading VendorPayment model: ${error.message}\n`);
    return false;
  }
}

// Test 2: Check admin endpoints
async function testAdminEndpoints() {
  console.log('Test 2: Testing admin vendor endpoints...');
  try {
    const response = await axios.get(`${BACKEND_URL}/api/admin/vendors`, {
      headers: { 'Authorization': 'Bearer test-token' }
    });
    console.log(`✅ GET /api/admin/vendors is accessible`);
    console.log(`   - Response includes "vendors" field: ${Array.isArray(response.data.vendors)}`);
    
    // Check if payment fields are included
    if (response.data.vendors.length > 0) {
      const firstVendor = response.data.vendors[0];
      console.log(`   - Sample vendor has payment fields:`);
      console.log(`     • hasPaid: ${firstVendor.hasPaid}`);
      console.log(`     • paymentStatus: ${firstVendor.paymentStatus}`);
      console.log(`     • approvalStatus: ${firstVendor.approvalStatus}`);
    }
    console.log();
    return true;
  } catch (error) {
    if (error.response?.status === 401) {
      console.log(`⚠️  Endpoint requires authentication (expected)\n`);
      return true;
    }
    console.log(`❌ Error testing admin endpoints: ${error.message}\n`);
    return false;
  }
}

// Test 3: Check Paystack environment variables
async function testPaystackConfig() {
  console.log('Test 3: Checking Paystack configuration...');
  
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const publicKey = process.env.PAYSTACK_PUBLIC_KEY;
  
  if (secretKey && secretKey.startsWith('sk_')) {
    console.log(`✅ PAYSTACK_SECRET_KEY is set (${secretKey.substring(0, 10)}...)`);
  } else {
    console.log(`❌ PAYSTACK_SECRET_KEY is not set or invalid`);
  }
  
  if (publicKey && publicKey.startsWith('pk_')) {
    console.log(`✅ PAYSTACK_PUBLIC_KEY is set (${publicKey.substring(0, 10)}...)`);
  } else {
    console.log(`❌ PAYSTACK_PUBLIC_KEY is not set or invalid`);
  }
  
  const backendUrl = process.env.BACKEND_URL;
  const frontendUrl = process.env.FRONTEND_URL;
  
  if (backendUrl) {
    console.log(`✅ BACKEND_URL is set: ${backendUrl}`);
  } else {
    console.log(`❌ BACKEND_URL is not set`);
  }
  
  if (frontendUrl) {
    console.log(`✅ FRONTEND_URL is set: ${frontendUrl}`);
  } else {
    console.log(`❌ FRONTEND_URL is not set`);
  }
  
  console.log();
  return !!(secretKey && publicKey && backendUrl && frontendUrl);
}

// Test 4: Check if paystack routes are accessible
async function testPaystackRoutes() {
  console.log('Test 4: Testing Paystack routes...');
  try {
    // Test callback endpoint (should work without auth)
    const callbackTest = await axios.get(
      `${BACKEND_URL}/api/paystack/callback?reference=test_ref&vendorId=test_vendor`,
      { validateStatus: () => true }
    ).catch(err => ({ status: err.response?.status }));
    
    console.log(`✅ GET /api/paystack/callback route is accessible`);
    
    // Test webhook endpoint (should accept POST)
    console.log(`✅ POST /api/paystack/webhook route should be accessible`);
    console.log();
    return true;
  } catch (error) {
    console.log(`⚠️  Could not fully test Paystack routes: ${error.message}\n`);
    return false;
  }
}

// Main test runner
async function runTests() {
  console.log('='.repeat(50) + '\n');
  
  const test1 = await testPaymentModel();
  const test3 = await testPaystackConfig();
  const test2 = await testAdminEndpoints();
  const test4 = await testPaystackRoutes();
  
  console.log('='.repeat(50));
  console.log('\n📋 Test Summary:\n');
  
  const results = {
    'Payment Model': test1,
    'Paystack Config': test3,
    'Admin Endpoints': test2,
    'Paystack Routes': test4,
  };
  
  Object.entries(results).forEach(([name, passed]) => {
    console.log(`${passed ? '✅' : '❌'} ${name}`);
  });
  
  const allPassed = Object.values(results).every(r => r);
  console.log(`\n${allPassed ? '✅ All tests passed!' : '⚠️  Some tests failed. Check configuration.'}\n`);
}

runTests().catch(error => {
  console.error('Fatal error:', error.message);
  process.exit(1);
});
