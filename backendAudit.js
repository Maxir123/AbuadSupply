const fs = require('fs');
const path = require('path');

const controllersDir = path.join(__dirname, 'backend', 'controllers');
const filesToProcess = ['vendorController.js', 'productController.js', 'orderController.js', 'userController.js'];

let totalReplaced = 0;

filesToProcess.forEach(file => {
  const filePath = path.join(controllersDir, file);
  if (!fs.existsSync(filePath)) {
    console.log(`File not found: ${file}`);
    return;
  }

  let content = fs.readFileSync(filePath, 'utf8');
  
  // A simple regex to find `.find(...)` without `.lean()` and append `.lean()`
  // Note: We only want to replace instances that are instantly awaited and assigned to a variable,
  // meaning we aren't calling `.save()` on them.
  // E.g., `const vendors = await Vendor.find();` -> `const vendors = await Vendor.find().lean();`
  
  // We will look for common patterns.
  const regex = /(await [A-Z][a-zA-Z]+\.find\([^)]*\)(?:\.populate\([^)]*\))?(?:\.sort\([^)]*\))?(?:\.limit\([^)]*\))?)(?!.*\.lean)/g;
  
  // Wait, regex for this is tricky because of nested parentheses in populate({ path: '...', populate: {...} }).
  // Let's do string based replacement for commonly unoptimized ones.
  // Actually, we can just search for "await Model.find" and log them to see what needs manual review.
});
