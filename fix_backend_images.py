import re

with open('backend/controllers/productController.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Add existingImages to destructured req.body
target1 = '''      isSponsored,
      variants: variantsRaw,
      specifications: specificationsRaw
    } = req.body;'''
new1 = '''      isSponsored,
      variants: variantsRaw,
      specifications: specificationsRaw,
      existingImages: existingImagesRaw
    } = req.body;'''
content = content.replace(target1, new1)

# Add image logic before findByIdAndUpdate
target2 = '''    if (specificationsRaw) {
      try {
        const parsedSpecifications = typeof specificationsRaw === 'string' ? JSON.parse(specificationsRaw) : specificationsRaw;
        updateData.specifications = parsedSpecifications;
      } catch {
        return res.status(400).json({ message: 'Invalid specifications format' });
      }
    }

    const updatedProduct = await Product.findByIdAndUpdate('''
new2 = '''    if (specificationsRaw) {
      try {
        const parsedSpecifications = typeof specificationsRaw === 'string' ? JSON.parse(specificationsRaw) : specificationsRaw;
        updateData.specifications = parsedSpecifications;
      } catch {
        return res.status(400).json({ message: 'Invalid specifications format' });
      }
    }
    
    let finalImages = [];
    if (existingImagesRaw) {
      try {
        finalImages = typeof existingImagesRaw === 'string' ? JSON.parse(existingImagesRaw) : existingImagesRaw;
      } catch {
        return res.status(400).json({ message: 'Invalid existingImages format' });
      }
    }
    
    if (req.files && req.files.length > 0) {
      const newUploadedImages = await uploadImages(req.files);
      finalImages = [...finalImages, ...newUploadedImages];
    }
    
    if (finalImages.length > 0) {
      updateData.images = finalImages;
    }

    const updatedProduct = await Product.findByIdAndUpdate('''
content = content.replace(target2, new2)

with open('backend/controllers/productController.js', 'w', encoding='utf-8') as f:
    f.write(content)
print("Backend product update image logic added")
