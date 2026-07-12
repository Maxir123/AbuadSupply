import re

file_path = 'c:\\Users\\maxBuisness\\OneDrive\\Documentos\\abuadsupply\\AbuadSupply\\frontend\\src\\components\\vendor\\AllOrdersTable.js'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add selectedOrderData state
state_search = r'const \[selectedOrderId, setSelectedOrderId\] = useState\(null\);'
state_replace = r'const [selectedOrderId, setSelectedOrderId] = useState(null);\n  const [selectedOrderData, setSelectedOrderData] = useState(null);'
content = re.sub(state_search, state_replace, content)

# 2. Update handlePreviewClick
preview_search = r'const handlePreviewClick = async \(orderId\) => \{\s*await dispatch\(fetchSingleOrder\(orderId\)\);\s*setOpenModal\(true\);\s*\};'
preview_replace = r'''const handlePreviewClick = (orderId) => {
    const orderData = orders.find(o => o._id === orderId);
    setSelectedOrderData(orderData);
    setOpenModal(true);
  };'''
content = re.sub(preview_search, preview_replace, content)

# 3. Replace singleOrder with selectedOrderData in the Modal rendering
# Since singleOrder could be used in many places, we can just destructure it or replace it globally where it appears like singleOrder?.
content = content.replace('singleOrder?.', 'selectedOrderData?.')

# 4. Modify columns definition to replace ID with Image
# The columns array has { field: "id", headerName: "Order ID", ... }
columns_search = r'\{ field: "id", headerName: "Order ID", minWidth: 180, flex: 1 \},'
columns_replace = r'''{ 
      field: "image", 
      headerName: "Item Image", 
      minWidth: 100, 
      flex: 0.8,
      renderCell: (params) => (
        <Box sx={{ display: "flex", alignItems: "center" }}>
          {params.value ? (
            <img src={params.value} alt="Item" style={{ width: 45, height: 45, objectFit: "cover", borderRadius: 8 }} />
          ) : (
            <Box sx={{ width: 45, height: 45, bgcolor: "grey.200", borderRadius: 2 }} />
          )}
        </Box>
      ),
    },'''
content = re.sub(columns_search, columns_replace, content)

# 5. Modify rows definition to include image
rows_search = r'const rows = filteredOrders\.map\(\(order\) => \(\{\s*id: order\._id,'
rows_replace = r'''const rows = filteredOrders.map((order) => ({
    id: order._id,
    image: order.items && order.items.length > 0 ? order.items[0].image : "",'''
content = re.sub(rows_search, rows_replace, content)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated AllOrdersTable.js successfully")
