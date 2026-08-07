import re

with open('frontend/src/redux/slices/productSlice.js', 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('product.id === updatedProduct.id', '(product._id || product.id) === (updatedProduct._id || updatedProduct.id)')

with open('frontend/src/redux/slices/productSlice.js', 'w', encoding='utf-8') as f:
    f.write(content)

print("Fixed productSlice.js matching logic")
