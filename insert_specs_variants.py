import re

with open('frontend/src/components/vendor/AllProducts.js', 'r', encoding='utf-8') as f:
    content = f.read()

target = '''                {/* Reviews */}'''

replacement = '''                {/* Specifications & Variants */}
                <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-2">
                  <Card className="shadow-none border-gray-200 bg-gray-50/50">
                    <CardContent className="p-2">
                      <h3 className="text-sm sm:text-lg font-bold text-gray-900 mb-2">Specifications</h3>
                      {product.specifications?.length > 0 ? (
                        <div className="space-y-1 text-sm text-gray-800">
                          {product.specifications.map((spec, i) => (
                            <p key={i} className="flex justify-between border-b border-gray-100 last:border-0 pb-1">
                              <span className="text-gray-500">{spec.key}:</span>
                              <span className="font-medium text-right">{spec.value}</span>
                            </p>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500 text-center py-2">No specifications.</p>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="shadow-none border-gray-200 bg-gray-50/50">
                    <CardContent className="p-2">
                      <h3 className="text-sm sm:text-lg font-bold text-gray-900 mb-2">Variants</h3>
                      {product.variants?.length > 0 ? (
                        <div className="space-y-2 text-sm text-gray-800">
                          {product.variants.map((v, i) => (
                            <div key={i} className="bg-white p-2 rounded border border-gray-100 shadow-sm">
                              <p className="font-bold text-gray-900 mb-1">{v.type}: {v.value}</p>
                              <div className="grid grid-cols-2 gap-1 text-xs">
                                <p><span className="text-gray-500">Stock:</span> {v.quantity}</p>
                                <p><span className="text-gray-500">+Price:</span> {v.additionalPrice ? "+" + v.additionalPrice : "0"}</p>
                                {v.sku && <p className="col-span-2 truncate"><span className="text-gray-500">SKU:</span> {v.sku}</p>}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500 text-center py-2">No variants.</p>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Reviews */}'''

content = content.replace(target, replacement)

with open('frontend/src/components/vendor/AllProducts.js', 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated AllProducts.js with specifications and variants view")
