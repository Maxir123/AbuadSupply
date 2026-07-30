const sharp = require('sharp');

(async () => {
  try {
    // Note: User uploaded a new file in the last request. We need the latest file from .user_uploaded
    const inputPath = "C:\\Users\\maxBuisness\\.gemini\\antigravity\\brain\\319f2e0f-e6b4-4498-bcbf-30e0b96e6384\\.user_uploaded\\media__1785412143625.jpg";
    const outputPath = "C:\\projects\\AbuadSupply\\frontend\\public\\favicon.ico";
    const outputPathAdmin = "C:\\projects\\AbuadSupply\\frontend-admin\\public\\favicon.ico";

    await sharp(inputPath)
      .trim({ background: '#000000', threshold: 15 })
      .resize(256, 256, { fit: 'contain', background: '#000000' }) // Optional, but Next.js likes square favicons
      .toFile(outputPath);

    await sharp(inputPath)
      .trim({ background: '#000000', threshold: 15 })
      .resize(256, 256, { fit: 'contain', background: '#000000' })
      .toFile(outputPathAdmin);
      
    console.log("Successfully cropped and saved favicons!");
  } catch (err) {
    console.error(err);
  }
})();
