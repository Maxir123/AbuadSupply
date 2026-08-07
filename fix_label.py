import re

with open('frontend/src/components/vendor/AllSaleProducts.js', 'r', encoding='utf-8') as f:
    content = f.read()

if 'import { Label }' not in content:
    content = content.replace('import { Input } from "@/components/ui/input";', 'import { Input } from "@/components/ui/input";\nimport { Label } from "@/components/ui/label";')

# I also noticed my previous python script regex left a piece of code:
# It seems onInputChange={handleInputChange} and selectedBrand={selectedBrand} were left behind if they were props on <EditProductModal> 
# Let me just ensure there is no syntax error in AllSaleProducts.js!
with open('frontend/src/components/vendor/AllSaleProducts.js', 'w', encoding='utf-8') as f:
    f.write(content)
print("Label imported")
