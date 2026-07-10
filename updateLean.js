const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'backend', 'controllers', 'adminController.js');
let content = fs.readFileSync(filePath, 'utf8');

const replacements = [
  { old: 'const users = await User.find();', new: 'const users = await User.find().lean();' },
  { old: 'const orders = await Order.find().populate("user").populate("items.productId");', new: 'const orders = await Order.find().populate("user").populate("items.productId").lean();' },
  { old: 'const products = await Product.find();', new: 'const products = await Product.find().lean();' },
  { old: 'const categories = await MainCategory.find().populate({ path: "subcategories", populate: { path: "subsubcategories" } });', new: 'const categories = await MainCategory.find().populate({ path: "subcategories", populate: { path: "subsubcategories" } }).lean();' },
  { old: "subcategories = await SubCategory.find({ mainCategory: mainCategory._id }).populate({ path: 'mainCategory', select: 'name slug imageUrl' }).populate('subsubcategories');", new: "subcategories = await SubCategory.find({ mainCategory: mainCategory._id }).populate({ path: 'mainCategory', select: 'name slug imageUrl' }).populate('subsubcategories').lean();" },
  { old: "subcategories = await SubCategory.find().populate({ path: 'mainCategory', select: 'name slug imageUrl' }).populate('subsubcategories');", new: "subcategories = await SubCategory.find().populate({ path: 'mainCategory', select: 'name slug imageUrl' }).populate('subsubcategories').lean();" },
  { old: "subSubcategories = await SubSubCategory.find({ subCategory: subCategory._id }).populate({ path: 'subCategory', select: 'name slug imageUrl mainCategory' });", new: "subSubcategories = await SubSubCategory.find({ subCategory: subCategory._id }).populate({ path: 'subCategory', select: 'name slug imageUrl mainCategory' }).lean();" },
  { old: "subSubcategories = await SubSubCategory.find().populate('subCategory');", new: "subSubcategories = await SubSubCategory.find().populate('subCategory').lean();" },
  { old: 'const coupons = await CouponCode.find().populate("vendorId").populate("selectedProducts");', new: 'const coupons = await CouponCode.find().populate("vendorId").populate("selectedProducts").lean();' },
  { old: 'const sales = await Sale.find();', new: 'const sales = await Sale.find().lean();' },
  { old: 'const brands = await Brand.find().sort({ createdAt: -1 });', new: 'const brands = await Brand.find().sort({ createdAt: -1 }).lean();' },
  { old: 'const notifications = await Notification.find().sort({ createdAt: -1 }).limit(20);', new: 'const notifications = await Notification.find().sort({ createdAt: -1 }).limit(20).lean();' },
  { old: "const payments = await VendorPayment.find({ approvalStatus: 'pending' }).populate('vendor', 'name email phoneNumber department matricNumber avatar').sort({ createdAt: -1 });", new: "const payments = await VendorPayment.find({ approvalStatus: 'pending' }).populate('vendor', 'name email phoneNumber department matricNumber avatar').sort({ createdAt: -1 }).lean();" },
  { old: "const payments = await VendorPayment.find(filter).populate('vendor', 'name email phoneNumber department matricNumber avatar status').sort({ createdAt: -1 });", new: "const payments = await VendorPayment.find(filter).populate('vendor', 'name email phoneNumber department matricNumber avatar status').sort({ createdAt: -1 }).lean();" },
  { old: "const payments = await VendorPayment.find({ paymentStatus: 'completed', approvalStatus: 'pending' }).populate('vendor', 'name email phoneNumber department matricNumber avatar status registrationFeePaid').sort({ createdAt: -1 });", new: "const payments = await VendorPayment.find({ paymentStatus: 'completed', approvalStatus: 'pending' }).populate('vendor', 'name email phoneNumber department matricNumber avatar status registrationFeePaid').sort({ createdAt: -1 }).lean();" }
];

let changed = 0;
replacements.forEach(r => {
  if (content.includes(r.old)) {
    content = content.replace(r.old, r.new);
    changed++;
  } else {
    console.log("NOT FOUND:", r.old);
  }
});

if (changed > 0) {
  fs.writeFileSync(filePath, content);
  console.log(`Updated ${changed} queries with .lean()`);
}
