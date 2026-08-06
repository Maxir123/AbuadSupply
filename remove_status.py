import re

with open('frontend/src/components/vendor/AllProducts.js', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Remove column definition
col_pattern = re.compile(r'\{\s*accessorKey:\s*"status",\s*header:\s*"Status",\s*cell:\s*\(\{\s*row\s*\}\)\s*=>\s*\{.*?\},\s*\},', re.DOTALL)
content = re.sub(col_pattern, '', content)

# 2. Remove mobile list view status badge
mobile_badge_pattern = re.compile(r'<Badge className=\{	ext-\[10px\] px-1\.5 py-0\.5 \$\{product\.status === \'approved\' \? \'bg-emerald-100 text-emerald-800\' : \'bg-yellow-100 text-yellow-800\'\}\}>\s*\{product\.status\?\.toUpperCase\(\) \|\| \'PENDING\'\}\s*</Badge>', re.DOTALL)
content = re.sub(mobile_badge_pattern, '', content)

# 3. Remove modal status badge
modal_badge_pattern = re.compile(r'<Badge className=\{product\.status === \'approved\' \? \'bg-emerald-100 text-emerald-800 text-\[10px\] sm:text-xs px-2 py-0\.5 border-none\' : \'bg-yellow-100 text-yellow-800 text-\[10px\] sm:text-xs px-2 py-0\.5 border-none\'\}>\s*\{product\.status\?\.toUpperCase\(\)\}\s*</Badge>', re.DOTALL)
content = re.sub(modal_badge_pattern, '', content)

with open('frontend/src/components/vendor/AllProducts.js', 'w', encoding='utf-8') as f:
    f.write(content)
print("Status badges removed.")
