// utils/uploadImages.js
const cloudinary = require("./cloudinary"); // Adjust the path if needed
const { isSafePublicUrl } = require("../core/validate");

const uploadImages = async (images) => {
  console.log("IMAGES (Buffers/Strings expected):", images.length);

  if (!Array.isArray(images)) {
    throw new Error("Images should be an array of Buffers, Base64 strings, or URLs.");
  }

  const imagesLinks = [];

  for (let i = 0; i < images.length; i++) {
    let imageItem = images[i];

    // If it's a Multer file object, it will have a buffer property
    if (imageItem && imageItem.buffer) {
      imageItem = imageItem.buffer;
    }

    try {
      const uploadPromise = new Promise((resolve, reject) => {
        // 1) Handle Buffers (e.g. from multer.memoryStorage)
        if (Buffer.isBuffer(imageItem)) {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: "products",
              format: "webp",
              quality: "auto",
              fetch_format: "auto",
              fetch_format: "auto",
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          );
          stream.end(imageItem);
        } 
        // 2) Handle Base64 Data URIs or validated public HTTPS URLs
        else if (
          typeof imageItem === "string" &&
          (imageItem.startsWith("data:image/") || isSafePublicUrl(imageItem))
        ) {
          cloudinary.uploader.upload(
            imageItem,
            {
              folder: "products",
              format: "webp",
              quality: "auto",
              fetch_format: "auto",
              fetch_format: "auto",
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          );
        } else {
          reject(new Error("Invalid image format. Expected Buffer, Base64 string, or remote URL."));
        }
      });

      const result = await uploadPromise;
      imagesLinks.push({
        public_id: result.public_id,
        url: result.secure_url,
      });
      
    } catch (error) {
      console.error("Error processing image for Cloudinary upload", error);
      throw new Error("Error processing image for Cloudinary upload.");
    }
  }

  return imagesLinks;
};

module.exports = uploadImages;
