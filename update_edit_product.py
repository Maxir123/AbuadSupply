import re

with open('frontend/src/components/vendor/EditProduct.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Add import for fetchVendorSingleProduct
content = content.replace('vendorUpdateProduct', 'vendorUpdateProduct, fetchVendorSingleProduct')

# Add product to useSelector
content = content.replace('const { vendorProducts } = useSelector((state) => state.products);', 'const { vendorProducts, product } = useSelector((state) => state.products);')

# Find useEffect and insert our new useEffects
target = '''  useEffect(() => {
    dispatch(fetchCategories());
    dispatch(fetchAllBrands());
  }, [dispatch]);'''

new_use_effects = '''  useEffect(() => {
    dispatch(fetchCategories());
    dispatch(fetchAllBrands());
    if (productId) {
      dispatch(fetchVendorSingleProduct(productId));
    }
  }, [dispatch, productId]);

  useEffect(() => {
    if (product && product._id === productId) {
      setProductData({
        name: product.name || "",
        description: product.description || "",
        mainCategory: product.mainCategory?.slug || "",
        subCategory: product.subCategory?.slug || "",
        subSubCategory: product.subSubCategory?.slug || "",
        brand: product.brand?.name || product.brand || "",
        originalPrice: product.compareAtPrice || product.originalPrice || product.price || "",
        discountPrice: product.price || "",
        stock: product.stock || "",
        isFeatured: product.isFeatured || false,
        specifications: product.specifications || [],
        variants: product.variants || [],
      });
      if (product.images && product.images.length > 0) {
        setImagePreviews(product.images.map(img => img.url));
      }
    }
  }, [product, productId]);'''

content = content.replace(target, new_use_effects)

with open('frontend/src/components/vendor/EditProduct.js', 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated EditProduct.js")
