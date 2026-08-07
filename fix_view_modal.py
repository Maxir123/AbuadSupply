import re

with open('frontend/src/components/vendor/AllProducts.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Remove categories from View Product Modal
content = re.sub(r'<p><span className="text-gray-500">Category:<\/span> \{product\.mainCategory\}<\/p>\s*<p><span className="text-gray-500">Sub:<\/span> \{product\.subCategory\}<\/p>\s*\{product\.subSubCategory && <p><span className="text-gray-500">Sub-Sub:<\/span> \{product\.subSubCategory\}<\/p>\}', '', content)

with open('frontend/src/components/vendor/AllProducts.js', 'w', encoding='utf-8') as f:
    f.write(content)
print("Removed categories from View Modal")
