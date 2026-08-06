import re

with open('backend/controllers/productController.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Add existingImages to destructured req.body
target1 = r'(\s+isSponsored,\s+variants:\s+variantsRaw,\s+specifications:\s+specificationsRaw\s+\}\s+=\s+req\.body;)'
def repl1(match):
    return match.group(1).replace('specifications: specificationsRaw', 'specifications: specificationsRaw,\n      existingImages: existingImagesRaw')
content = re.sub(target1, repl1, content)

with open('backend/controllers/productController.js', 'w', encoding='utf-8') as f:
    f.write(content)
print("existingImages fixed")
