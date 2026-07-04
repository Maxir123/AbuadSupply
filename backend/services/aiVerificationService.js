const crypto = require("crypto");
const vision = require("@google-cloud/vision");
const sharp = require("sharp");

class AIVerificationService {
  constructor() {
    // Initialize Google Cloud Vision Client
    // Ensure GOOGLE_APPLICATION_CREDENTIALS environment variable is set in production
    this.visionClient = new vision.ImageAnnotatorClient({
      keyFilename: process.env.GOOGLE_CREDENTIALS_JSON, 
    });
  }

  /**
   * Verify student ID card image using real AI OCR and anti-spoofing heuristics.
   * @param {Buffer} imageBuffer - Buffer of the uploaded ID image.
   * @param {string} submittedMatricNumber - The matric number the user claims to have.
   * @returns {object} result - Detailed verification report.
   */
  async verifyStudentId(imageBuffer, submittedMatricNumber) {
    const startTime = Date.now();

    // Base verification result structure
    const result = {
      status: "completed",
      isIdDetected: false,
      isFakeDetected: false,
      confidenceScore: 0,
      extractedMatricNumber: null,
      matricNumberMatch: false,
      isDuplicateId: false,
      isPreviouslyVerified: false,
      fraudFlags: [],
      ocrRaw: "",
      ocrConfidence: 0,
      processingTime: 0,
      modelVersion: "ai-vision-v2.0.0",
      errors: [],
    };

    try {
      // 1. Image Preprocessing & Validation using Sharp
      const image = sharp(imageBuffer);
      const metadata = await image.metadata();

      const minWidth = 300;
      const minHeight = 200;
      
      // Check for image quality and suspicious aspect ratios
      if (metadata.width < minWidth || metadata.height < minHeight) {
        result.fraudFlags.push("image_resolution_too_low");
        result.isFakeDetected = true;
      }

      const aspectRatio = metadata.width / metadata.height;
      if (aspectRatio < 0.5 || aspectRatio > 3.0) {
        result.fraudFlags.push("suspicious_aspect_ratio");
      }

      // Auto-orient and convert to buffer for Google Vision API
      const processedImageBuffer = await image.rotate().toBuffer();

      // 2. Perform real OCR using Google Cloud Vision
      const [ocrResult] = await this.visionClient.textDetection(processedImageBuffer);
      const detections = ocrResult.textAnnotations || [];
      
      if (detections.length === 0) {
        result.fraudFlags.push("no_text_detected");
        result.isIdDetected = false;
      } else {
        // The first element in textAnnotations contains the entire block of text
        const fullText = detections[0].description;
        result.ocrRaw = fullText;
        result.isIdDetected = true;

        // Extract confidence from Google Vision if available, otherwise default to a high baseline if text exists
        result.ocrConfidence = ocrResult.fullTextAnnotation?.pages[0]?.confidence || 0.85;

        // 3. Extract Matriculation Number
        // Matches typical university formats (e.g., 18/47CS/012, AB/123456, etc.)
        const matricRegex = /([A-Z0-9]{2,5}\/?\s*\d{2,7})/i;
        const matricMatch = fullText.match(matricRegex);
        
        if (matricMatch) {
          result.extractedMatricNumber = matricMatch[0].replace(/\s+/g, "").toUpperCase();
        } else {
          result.fraudFlags.push("matric_number_not_found_on_id");
        }

        // 4. Compare extracted matric number with the submitted one
        if (result.extractedMatricNumber && submittedMatricNumber) {
          const normalizedExtracted = result.extractedMatricNumber.replace(/[^\w]/g, "");
          const normalizedSubmitted = submittedMatricNumber.replace(/[^\w]/g, "");
          result.matricNumberMatch = normalizedExtracted === normalizedSubmitted;
          
          if (!result.matricNumberMatch) {
            result.fraudFlags.push("matric_number_mismatch");
          }
        }
      }

      // 5. Database Duplicate Check
      // Verify if this ID has already been used by an approved/under_review vendor
      const VendorApplication = require("../models/vendorApplicationModel");
      if (result.extractedMatricNumber) {
        const existingApplication = await VendorApplication.findOne({
          "aiVerification.extractedMatricNumber": result.extractedMatricNumber,
          status: { $in: ["approved", "under_review"] },
        });

        if (existingApplication) {
          result.isDuplicateId = true;
          result.isPreviouslyVerified = existingApplication.status === "approved";
          result.fraudFlags.push("duplicate_id_detected");
        }
      }

      // 6. Final Scoring and Status Assessment
      result.confidenceScore = this.calculateConfidence(result);

      if (result.fraudFlags.length > 0 && result.confidenceScore < 50) {
        result.isFakeDetected = true;
      }

      result.processingTime = Date.now() - startTime;

    } catch (err) {
      result.status = "failed";
      result.errors.push({ message: err.message, code: "VERIFICATION_ERROR" });
    }

    return result;
  }

  /**
   * Calculate overall confidence score based on verification factors.
   * * @param {object} result - The current verification state.
   * @returns {number} score - A value between 0 and 100.
   */
  calculateConfidence(result) {
    let score = 0;

    // Base score from OCR confidence (Max 40)
    score += result.ocrConfidence * 40;

    // ID detected bonus (Max 20)
    if (result.isIdDetected) score += 20;

    // Matric number match bonus (Max 25)
    if (result.matricNumberMatch) score += 25;

    // Clean record bonus (Max 15)
    if (result.fraudFlags.length === 0) score += 15;

    // Deduct for fraud flags
    score -= result.fraudFlags.length * 15;

    // Ensure score stays safely between 0 and 100
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Generate secure signed URL for student ID access.
   * * @param {string} filePath - The path to the stored image.
   * @param {number} expiresInMinutes - Expiration time in minutes.
   * @returns {object} Contains url, expires timestamp, and signature.
   */
  generateSignedUrl(filePath, expiresInMinutes = 30) {
    const expires = Date.now() + expiresInMinutes * 60 * 1000;
    const signature = crypto
      .createHmac("sha256", process.env.JWT_SECRET || "fallback_secret_key")
      .update(`${filePath}:${expires}`)
      .digest("hex");
      
    return {
      url: `${filePath}?expires=${expires}&signature=${signature}`,
      expires,
      signature,
    };
  }

  /**
   * Verify signed URL for secure ID access.
   * * @param {string} filePath - The path to the stored image.
   * @param {number} expires - Timestamp when the URL expires.
   * @param {string} signature - The cryptographic signature to verify.
   * @returns {boolean} True if valid, false if expired or tampered with.
   */
  verifySignedUrl(filePath, expires, signature) {
    if (Date.now() > expires) return false;
    
    const expected = crypto
      .createHmac("sha256", process.env.JWT_SECRET || "fallback_secret_key")
      .update(`${filePath}:${expires}`)
      .digest("hex");
      
    return signature === expected;
  }
}

module.exports = new AIVerificationService();