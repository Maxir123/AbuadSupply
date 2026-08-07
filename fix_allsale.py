import re

with open('frontend/src/components/vendor/AllSaleProducts.js', 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('import EditProductModal from "../common/ProductEditModal";', '')

target_modal = re.compile(r'\{\/\* ── Edit Product Modal ── \*\/\}.*?<EditProductModal[^>]+>.*?</EditProductModal>', re.DOTALL)
replacement_modal = '''{/* ── Edit Sale Modal ── */}
      <Dialog open={openEditModal} onOpenChange={setOpenEditModal}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Sale Product</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="discountPrice" className="text-right">
                Sale Price
              </Label>
              <Input
                id="discountPrice"
                name="discountPrice"
                type="number"
                value={updatedSale.discountPrice}
                onChange={handleInputChange}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="stock" className="text-right">
                Stock
              </Label>
              <Input
                id="stock"
                name="stock"
                type="number"
                value={updatedSale.stock}
                onChange={handleInputChange}
                className="col-span-3"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeEditModal}>Cancel</Button>
            <Button onClick={handleUpdateSale}>Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>'''

content = re.sub(target_modal, replacement_modal, content)

# Check if there is self closing
target_modal2 = re.compile(r'\{\/\* ── Edit Product Modal ── \*\/\}.*?<EditProductModal[^>]+\/>', re.DOTALL)
content = re.sub(target_modal2, replacement_modal, content)

with open('frontend/src/components/vendor/AllSaleProducts.js', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated AllSaleProducts.js")
