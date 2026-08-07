import re

with open('frontend/src/components/vendor/AllProducts.js', 'r', encoding='utf-8') as f:
    content = f.read()

target_handle = re.compile(r'const handleProductEdit = \(product\) => \{\s*router\.push\(/vendor/edit-product/\);\s*\};', re.DOTALL)
replacement_handle = '''const handleProductEdit = (product) => {
    router.push(`/vendor/edit-product/${product._id || product.id}`);
  };'''

content = re.sub(target_handle, replacement_handle, content)

with open('frontend/src/components/vendor/AllProducts.js', 'w', encoding='utf-8') as f:
    f.write(content)

print("Fixed handleProductEdit routing string interpolation bug")
