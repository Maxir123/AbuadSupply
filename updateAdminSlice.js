const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'frontend-admin', 'redux', 'adminSlice.js');
let content = fs.readFileSync(filePath, 'utf8');

const staticThunks = [
  'fetchCategories',
  'fetchSubcategories',
  'fetchSubSubcategories',
  'fetchAllBrands'
];

const dynamicThunks = [
  'fetchAllUsers',
  'fetchUserOrders',
  'fetchAllVendors',
  'fetchVendorById',
  'fetchOrders',
  'fetchSingleOrder',
  'fetchAllProducts',
  'fetchSingleProduct',
  'fetchAllCoupons',
  'fetchAllSales',
  'fetchSingleSale',
  'fetchAdminProfile',
  'fetchAdminDashboardStats',
  'fetchWeeklyTrends',
  'fetchAdminNotificationCount',
  'fetchAdminNotifications'
];

const allThunks = [...staticThunks, ...dynamicThunks];

for (const thunk of allThunks) {
  let conditionCode = `withThrottle("${thunk}")`;
  if (staticThunks.includes(thunk)) {
    let stateKey = thunk.replace('fetch', '');
    stateKey = stateKey.charAt(0).toLowerCase() + stateKey.slice(1);
    if (thunk === 'fetchAllBrands') stateKey = 'brands';
    if (thunk === 'fetchCategories') stateKey = 'categories';
    conditionCode = `withStaticCache("${stateKey}")`;
  }
  
  const searchStr = `export const ${thunk} = createAsyncThunk(`;
  const startIndex = content.indexOf(searchStr);
  if (startIndex === -1) {
    console.log(`Not found: ${thunk}`);
    continue;
  }
  
  // We need to carefully find the matching closing parenthesis of createAsyncThunk(
  // The easiest way is to find the NEXT instance of '\n);' after startIndex.
  let endIdx = content.indexOf('\n);', startIndex);
  if (endIdx === -1) {
    console.log(`Could not find end for ${thunk}`);
    continue;
  }
  
  content = content.substring(0, endIdx) + `,\n  { condition: ${conditionCode} }` + content.substring(endIdx);
  console.log(`Injected into ${thunk}`);
}

fs.writeFileSync(filePath, content);
console.log('Done!');
