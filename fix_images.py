import re

with open('frontend/src/components/vendor/EditProduct.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace state definitions
content = content.replace('const [imageFiles, setImageFiles] = useState([]);', 'const [newImageFiles, setNewImageFiles] = useState([]);\n  const [existingImages, setExistingImages] = useState([]);')
content = content.replace('const [imagePreviews, setImagePreviews] = useState([]);', '')

# Replace useEffect image initialization
content = content.replace('setImagePreviews(product.images.map(img => img.url));', 'setExistingImages(product.images);')

# Replace handleImageUpload
old_handle = '''  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    setImageFiles((prev) => [...prev, ...files]);
    const previews = files.map((file) => URL.createObjectURL(file));
    setImagePreviews((prev) => [...prev, ...previews]);
    if (errors.images) setErrors((prev) => ({ ...prev, images: "" }));
  };'''
new_handle = '''  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    setNewImageFiles((prev) => [...prev, ...files]);
    if (errors.images) setErrors((prev) => ({ ...prev, images: "" }));
  };'''
content = content.replace(old_handle, new_handle)

# Replace removeImage
old_remove = '''  const removeImage = (index) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
    if (errors.images) setErrors((prev) => ({ ...prev, images: "" }));
  };'''
new_remove = '''  const removeExistingImage = (index) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
  };
  const removeNewImage = (index) => {
    setNewImageFiles((prev) => prev.filter((_, i) => i !== index));
  };'''
content = content.replace(old_remove, new_remove)

# Replace image preview render loop
old_render = '''              {imagePreviews.map((preview, idx) => (
                <div key={idx} className="relative group w-20 h-20 sm:w-24 sm:h-24 md:w-32 md:h-32 border border-gray-200 rounded-lg overflow-hidden">
                  <NextImage src={preview} alt="Preview" fill className="object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="text-white w-5 h-5 sm:w-6 sm:h-6" />
                  </button>
                </div>
              ))}'''
new_render = '''              {existingImages.map((img, idx) => (
                <div key={existing-} className="relative group w-20 h-20 sm:w-24 sm:h-24 md:w-32 md:h-32 border border-gray-200 rounded-lg overflow-hidden">
                  <NextImage src={img.url} alt="Existing Preview" fill className="object-cover" />
                  <button
                    type="button"
                    onClick={() => removeExistingImage(idx)}
                    className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="text-white w-5 h-5 sm:w-6 sm:h-6" />
                  </button>
                </div>
              ))}
              {newImageFiles.map((file, idx) => (
                <div key={
ew-} className="relative group w-20 h-20 sm:w-24 sm:h-24 md:w-32 md:h-32 border border-gray-200 rounded-lg overflow-hidden">
                  <NextImage src={URL.createObjectURL(file)} alt="New Preview" fill className="object-cover" />
                  <button
                    type="button"
                    onClick={() => removeNewImage(idx)}
                    className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="text-white w-5 h-5 sm:w-6 sm:h-6" />
                  </button>
                </div>
              ))}'''
content = content.replace(old_render, new_render)

# Update submit handler to pass existingImages and newImageFiles
content = content.replace('imageFiles.forEach((file) => formData.append("images", file));', 'formData.append("existingImages", JSON.stringify(existingImages));\n    newImageFiles.forEach((file) => formData.append("images", file));')

# Validate images
content = content.replace('if (imageFiles.length === 0) newErrors.images = "Please upload at least one image.";', 'if (existingImages.length === 0 && newImageFiles.length === 0) newErrors.images = "Please upload at least one image.";')


with open('frontend/src/components/vendor/EditProduct.js', 'w', encoding='utf-8') as f:
    f.write(content)
print("Image logic updated successfully.")
