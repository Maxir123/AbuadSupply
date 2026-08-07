import re

with open('frontend/src/components/vendor/AllSaleProducts.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace <EditProductModal ... /> with the Dialog
target_modal = re.compile(r'<EditProductModal.*?\/>', re.DOTALL)
replacement_modal = '''<Dialog open={openEditModal} onOpenChange={setOpenEditModal}>
        <DialogContent className="sm:max-w-[425px] bg-white">
          <DialogHeader>
            <DialogTitle>Edit Sale Product</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="discountPrice" className="text-right text-sm">
                Sale Price
              </Label>
              <Input
                id="discountPrice"
                name="discountPrice"
                type="number"
                value={updatedSale.discountPrice}
                onChange={handleInputChange}
                className="col-span-3 text-sm h-10"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="stock" className="text-right text-sm">
                Stock
              </Label>
              <Input
                id="stock"
                name="stock"
                type="number"
                value={updatedSale.stock}
                onChange={handleInputChange}
                className="col-span-3 text-sm h-10"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeEditModal} className="h-10 text-sm">Cancel</Button>
            <Button onClick={handleUpdateSale} className="h-10 text-sm bg-blue-600 hover:bg-blue-700 text-white">Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>'''

content = re.sub(target_modal, replacement_modal, content)

with open('frontend/src/components/vendor/AllSaleProducts.js', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated AllSaleProducts.js")
