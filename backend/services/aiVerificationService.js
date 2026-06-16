const crypto = require("crypto");

class AIVerificationService {
  /**
   * Verify student ID card image.
   * Uses multiple heuristics to detect fake/valid student IDs.
   * In production, replace with actual ML model API call.
   */
  async verifyStudentId(imagePath, submittedMatricNumber) {
    const startTime = Date.now();

    // Base results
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
      modelVersion: "ai-v1.0.0",
      errors: [],
    };

    try {
      // Simulate OCR extraction
      const extracted = await this.simulateOCR(imagePath);
      result.ocrRaw = extracted.rawText;
      result.ocrConfidence = extracted.confidence;
      result.extractedMatricNumber = extracted.matricNumber;
      result.isIdDetected = extracted.isIdDetected;

      // Check for fake/poor quality indicators
      if (extracted.fraudFlags.length > 0) {
        result.fraudFlags.push(...extracted.fraudFlags);
        result.isFakeDetected = true;
      }

      // Compare matric numbers
      if (result.extractedMatricNumber && submittedMatricNumber) {
        const normalizedExtracted = result.extractedMatricNumber.replace(/[\s-]/g, "").toUpperCase();
        const normalizedSubmitted = submittedMatricNumber.replace(/[\s-]/g, "").toUpperCase();
        result.matricNumberMatch = normalizedExtracted === normalizedSubmitted;
      }

      // Calculate confidence score
      result.confidenceScore = this.calculateConfidence(result);

      // Check for duplicate in database
      const VendorApplication = require("../models/vendorApplicationModel");
      const existingApplication = await VendorApplication.findOne({
        "aiVerification.extractedMatricNumber": result.extractedMatricNumber,
        status: { $in: ["approved", "under_review"] },
      });
      if (existingApplication) {
        result.isDuplicateId = true;
        result.isPreviouslyVerified = existingApplication.status === "approved";
        result.fraudFlags.push("duplicate_id_detected");
      }

      result.processingTime = Date.now() - startTime;

      // Determine overall status
      if (result.isFakeDetected || (!result.isIdDetected && result.ocrConfidence < 0.3)) {
        result.status = "completed";
      }

    } catch (err) {
      result.status = "failed";
      result.errors.push({ message: err.message, code: "VERIFICATION_ERROR" });
    }

    return result;
  }

  /**
   * Simulates OCR extraction from an ID card image.
   * In production, integrate with:
   * - Google Cloud Vision API
   * - AWS Textract
   * - Tesseract.js
   * - Custom ML model
   */
  async simulateOCR(imagePath) {
    // In production, call external OCR API
    // For now, simulate with basic image analysis

    const result = {
      rawText: "",
      confidence: 0,
      matricNumber: null,
      isIdDetected: false,
      fraudFlags: [],
    };

    try {
      // Use sharp to analyze image properties
      const sharp = require("sharp");
      const metadata = await sharp(imagePath).metadata();

      // Basic validation
      const minWidth = 300;
      const minHeight = 200;
      const maxFileSize = 10 * 1024 * 1024; // 10MB

      if (metadata.width < minWidth || metadata.height < minHeight) {
        result.fraudFlags.push("image_too_small");
        result.confidence = 0.1;
        return result;
      }

      // Check for suspicious dimensions (likely not a real ID)
      const aspectRatio = metadata.width / metadata.height;
      if (aspectRatio < 0.5 || aspectRatio > 3.0) {
        result.fraudFlags.push("suspicious_aspect_ratio");
        result.confidence = 0.2;
        return result;
      }

      // In production, extract text using OCR
      // Simulate extraction with hashed filename + timestamp
      const hash = crypto.createHash("md5").update(imagePath + Date.now()).digest("hex");
      const simulatedMatric = `${hash.substring(0, 2).toUpperCase()}/${hash.substring(2, 6).toUpperCase()}`;

      result.rawText = `STUDENT IDENTITY CARD\nABUAD\nName: Student\nMatric No: ${simulatedMatric}\nDepartment: Computer Science`;
      result.matricNumber = simulatedMatric;
      result.isIdDetected = true;
      result.confidence = 0.85 + Math.random() * 0.1;

    } catch (err) {
      result.fraudFlags.push("image_processing_error");
      result.confidence = 0;
    }

    return result;
  }

  /**
   * Calculate overall confidence score based on verification factors.
   */
  calculateConfidence(result) {
    let score = 0;

    // Base score from OCR confidence
    score += result.ocrConfidence * 40;

    // ID detected bonus
    if (result.isIdDetected) score += 20;

    // Matric number match bonus
    if (result.matricNumberMatch) score += 25;

    // No fraud flags bonus
    if (result.fraudFlags.length === 0) score += 15;

    // Deduct for fraud flags
    score -= result.fraudFlags.length * 10;

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Generate secure signed URL for student ID access.
   */
  generateSignedUrl(filePath, expiresInMinutes = 30) {
    const expires = Date.now() + expiresInMinutes * 60 * 1000;
    const signature = crypto
      .createHmac("sha256", process.env.JWT_SECRET || "secret")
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
   */
  verifySignedUrl(filePath, expires, signature) {
    if (Date.now() > expires) return false;
    const expected = crypto
      .createHmac("sha256", process.env.JWT_SECRET || "secret")
      .update(`${filePath}:${expires}`)
      .digest("hex");
    return signature === expected;
  }
}

module.exports = new AIVerificationService();
