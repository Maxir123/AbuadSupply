import re

with open('c:\\Users\\maxBuisness\\OneDrive\\Documentos\\abuadsupply\\AbuadSupply\\backend\\controllers\\orderController.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Fix 1: getVendorOrders
get_vendor_orders = re.search(r'const getVendorOrders.*?\}\);', content, re.DOTALL)
if get_vendor_orders:
    new_block = get_vendor_orders.group(0).replace('req.user._id', 'req.vendor._id')
    content = content.replace(get_vendor_orders.group(0), new_block)

# Fix 2: updateOrderStatus
update_order_status = re.search(r'const updateOrderStatus.*?\}\);', content, re.DOTALL)
if update_order_status:
    new_block = update_order_status.group(0).replace('req.user._id', 'req.vendor._id')
    content = content.replace(update_order_status.group(0), new_block)

# Fix 3: deleteOrder
delete_order = re.search(r'const deleteOrder.*?\}\);', content, re.DOTALL)
if delete_order:
    new_block = delete_order.group(0).replace('req.user._id', 'req.vendor._id')
    content = content.replace(delete_order.group(0), new_block)

# Fix 4: getVendorRefundedOrders
get_vendor_refunded = re.search(r'const getVendorRefundedOrders.*?\}\);', content, re.DOTALL)
if get_vendor_refunded:
    new_block = get_vendor_refunded.group(0).replace('req.user._id', 'req.vendor._id')
    content = content.replace(get_vendor_refunded.group(0), new_block)

with open('c:\\Users\\maxBuisness\\OneDrive\\Documentos\\abuadsupply\\AbuadSupply\\backend\\controllers\\orderController.js', 'w', encoding='utf-8') as f:
    f.write(content)
print('Fixed req.user._id bugs in orderController.js')
