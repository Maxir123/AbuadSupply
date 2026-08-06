import re

with open('frontend/src/components/vendor/AllProducts.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace handleProductEdit
target_handle = '''  const handleProductEdit = (product) => {
    setSelectedProduct(product);
    setUpdatedProduct({
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      originalPrice: product.originalPrice,
      discountPrice: product.discountPrice,
      stock: product.stock,
      brand: product.brand || "No brand",
      mainCategory: product.mainCategory,
      subCategory: product.subCategory,
      subSubCategory: product.subSubCategory,
    });
    setMainCategory(product.mainCategory);
    setSubCategory(product.subCategory);
    setSubSubCategory(product.subSubCategory);
    setSelectedBrand(product.brand || "No brand");
    setOpenEditModal(true);
  };'''

new_handle = '''  const handleProductEdit = (product) => {
    router.push(/vendor/edit-product/);
  };'''

content = content.replace(target_handle, new_handle)

# Remove EditProductModal tag
modal_regex = re.compile(r'\{\/\* Edit Product Modal \(already minimised\) \*\/\}.*?<EditProductModal[^>]+>.*?</EditProductModal>', re.DOTALL)
content = re.sub(modal_regex, '', content)
# It might be self closing or have children, let's just do it directly if it doesn't have children
modal_regex2 = re.compile(r'\{\/\* Edit Product Modal \(already minimised\) \*\/\}.*?<EditProductModal[^>]+\/>', re.DOTALL)
content = re.sub(modal_regex2, '', content)

with open('frontend/src/components/vendor/AllProducts.js', 'w', encoding='utf-8') as f:
    f.write(content)
print("AllProducts.js updated.")
