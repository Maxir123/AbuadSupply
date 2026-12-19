const cloudinary = require('../utils/cloudinary');
const { isSafePublicUrl } = require('../core/validate');

const MAX_IMAGES_PER_POST = 10;
const MAX_VIDEOS_PER_POST = 1;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB
const MAX_VIDEO_SECONDS = Number(process.env.SOCIAL_MAX_VIDEO_SECONDS) || 180;

const ALLOWED_IMAGE_FORMATS = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
const ALLOWED_VIDEO_FORMATS = ['mp4', 'mov', 'webm'];

function getCloudName() {
  return (process.env.CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME || '').trim();
}

function isAllowedCloudinaryUrl(rawUrl) {
  if (!isSafePublicUrl(rawUrl)) return false;
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  const host = parsed.hostname.toLowerCase();
  if (host !== 'res.cloudinary.com' && !host.endsWith('.cloudinary.com')) {
    return false;
  }
  const cloudName = getCloudName();
  if (cloudName && !parsed.pathname.toLowerCase().startsWith(`/${cloudName.toLowerCase()}/`)) {
    return false;
  }
  return true;
}

/**
 * Generates a lightweight JPG poster URL for Cloudinary-hosted videos
 * so Nigerian mobile feeds load thumbnails before streaming full video.
 */
function deriveCloudinaryPosterUrl(videoUrl) {
  if (typeof videoUrl !== 'string' || !videoUrl.includes('/video/upload/')) return '';
  return videoUrl
    .replace('/video/upload/', '/video/upload/so_0,f_jpg,q_auto:eco,w_720/')
    .replace(/\.(mp4|mov|webm|mkv)(\?.*)?$/i, '.jpg$2');
}

/**
 * Issues short-lived signed parameters for direct browser -> Cloudinary upload.
 * Prevents unauthenticated or oversized abuse cleanly.
 */
function generateSignedUploadParams({ userId, resourceType = 'image' }) {
  if (!['image', 'video'].includes(resourceType)) {
    const err = new Error('resourceType must be "image" or "video"');
    err.statusCode = 400;
    throw err;
  }

  const cloudName = getCloudName();
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    const err = new Error('Media upload service is not configured.');
    err.statusCode = 503;
    throw err;
  }

  const timestamp = Math.round(Date.now() / 1000);
  const folder = `abuadsupply/social/${userId}/${resourceType}s`;
  const allowedFormats =
    resourceType === 'video'
      ? ALLOWED_VIDEO_FORMATS.join(',')
      : ALLOWED_IMAGE_FORMATS.join(',');

  const paramsToSign = {
    timestamp,
    folder,
    allowed_formats: allowedFormats,
  };

  const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

  return {
    signature,
    timestamp,
    cloudName,
    apiKey,
    folder,
    resourceType,
    allowedFormats: resourceType === 'video' ? ALLOWED_VIDEO_FORMATS : ALLOWED_IMAGE_FORMATS,
    maxBytes: resourceType === 'video' ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES,
    maxDurationSeconds: resourceType === 'video' ? MAX_VIDEO_SECONDS : undefined,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
  };
}

/**
 * Validates attached post media metadata after Cloudinary upload.
 */
function validateSocialMediaArray(rawMedia = []) {
  if (rawMedia === undefined || rawMedia === null) return [];
  if (!Array.isArray(rawMedia)) {
    const err = new Error('media must be an array');
    err.statusCode = 400;
    throw err;
  }
  if (rawMedia.length > MAX_IMAGES_PER_POST) {
    const err = new Error(`Maximum ${MAX_IMAGES_PER_POST} media items allowed per post`);
    err.statusCode = 400;
    throw err;
  }

  let imageCount = 0;
  let videoCount = 0;
  const validated = [];

  for (const item of rawMedia) {
    if (!item || typeof item !== 'object') {
      const err = new Error('Invalid media item payload');
      err.statusCode = 400;
      throw err;
    }

    const type = item.type;
    if (!['image', 'video'].includes(type)) {
      const err = new Error('Media type must be "image" or "video"');
      err.statusCode = 400;
      throw err;
    }

    if (!isAllowedCloudinaryUrl(item.url)) {
      const err = new Error('Media URL must be a valid Cloudinary asset URL');
      err.statusCode = 400;
      throw err;
    }

    if (type === 'video') {
      videoCount += 1;
      if (imageCount > 0) {
        const err = new Error('Cannot mix video and images in a single post');
        err.statusCode = 400;
        throw err;
      }
      if (videoCount > MAX_VIDEOS_PER_POST) {
        const err = new Error('At most 1 video is allowed per post');
        err.statusCode = 400;
        throw err;
      }
      if (item.bytes !== undefined && Number(item.bytes) > MAX_VIDEO_BYTES) {
        const err = new Error(`Video file exceeds ${MAX_VIDEO_BYTES / (1024 * 1024)}MB limit`);
        err.statusCode = 400;
        throw err;
      }
      if (item.durationSeconds !== undefined && Number(item.durationSeconds) > MAX_VIDEO_SECONDS) {
        const err = new Error(`Video duration cannot exceed ${MAX_VIDEO_SECONDS} seconds`);
        err.statusCode = 400;
        throw err;
      }
    } else {
      imageCount += 1;
      if (videoCount > 0) {
        const err = new Error('Cannot mix video and images in a single post');
        err.statusCode = 400;
        throw err;
      }
      if (item.bytes !== undefined && Number(item.bytes) > MAX_IMAGE_BYTES) {
        const err = new Error(`Image file exceeds ${MAX_IMAGE_BYTES / (1024 * 1024)}MB limit`);
        err.statusCode = 400;
        throw err;
      }
    }

    const posterUrl =
      type === 'video'
        ? item.posterUrl && isAllowedCloudinaryUrl(item.posterUrl)
          ? item.posterUrl
          : deriveCloudinaryPosterUrl(item.url)
        : '';

    validated.push({
      type,
      url: String(item.url).trim(),
      publicId: item.publicId ? String(item.publicId).slice(0, 200) : '',
      posterUrl,
      width: item.width ? Math.max(0, Math.round(Number(item.width))) : undefined,
      height: item.height ? Math.max(0, Math.round(Number(item.height))) : undefined,
      durationSeconds:
        item.durationSeconds !== undefined ? Math.max(0, Number(item.durationSeconds)) : undefined,
      bytes: item.bytes !== undefined ? Math.max(0, Math.round(Number(item.bytes))) : undefined,
      format: item.format ? String(item.format).toLowerCase().slice(0, 16) : undefined,
    });
  }

  return validated;
}

module.exports = {
  MAX_IMAGES_PER_POST,
  MAX_VIDEOS_PER_POST,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  MAX_VIDEO_SECONDS,
  isAllowedCloudinaryUrl,
  deriveCloudinaryPosterUrl,
  generateSignedUploadParams,
  validateSocialMediaArray,
};
