require('dotenv').config();
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const testImage = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

(async () => {
  console.log('Cloud name:', process.env.CLOUDINARY_CLOUD_NAME);
  console.log('API key set:', !!process.env.CLOUDINARY_API_KEY);
  console.log('API secret set:', !!process.env.CLOUDINARY_API_SECRET);
  console.log('\nUploading 1x1 test image to Cloudinary...\n');

  try {
    const result = await cloudinary.uploader.upload(testImage, {
      folder: 'test',
    });
    console.log('✅ Upload succeeded!');
    console.log('Secure URL:', result.secure_url);
    console.log('Public ID:', result.public_id);
  } catch (err) {
    console.error('❌ Upload failed!');
    console.error('Error:', err);
  }
})();
