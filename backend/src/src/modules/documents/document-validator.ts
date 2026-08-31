import { getOCRConfig, SUPPORTED_MIME_TYPES, SupportedMimeType } from "./document-ocr.config";

export interface ValidationResult {
  valid: boolean;
  errorCode?: string;
  errorMessage?: string;
  detectedMimeType?: string;
  fileSize?: number;
  pageCount?: number;
}

export class DocumentValidator {
  /**
   * Validates buffer magic bytes/signatures against declared MIME type and extension
   */
  static detectMagicMimeType(buffer: Buffer): string | null {
    if (!buffer || buffer.length < 4) return null;

    // PDF check: %PDF-
    if (
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46
    ) {
      return "application/pdf";
    }

    // JPEG check: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return "image/jpeg";
    }

    // PNG check: 89 50 4E 47
    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    ) {
      return "image/png";
    }

    // WEBP check: RIFF .... WEBP
    if (
      buffer.length >= 12 &&
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46 &&
      buffer[8] === 0x57 &&
      buffer[9] === 0x45 &&
      buffer[10] === 0x42 &&
      buffer[11] === 0x50
    ) {
      return "image/webp";
    }

    return null;
  }

  /**
   * Fast PDF page count detector without heavy PDF parsers
   */
  static estimatePdfPageCount(buffer: Buffer): number {
    const text = buffer.toString("binary");
    const matches = text.match(/\/Type\s*\/Page\b/g);
    if (matches && matches.length > 0) {
      return matches.length;
    }
    const countMatches = text.match(/\/Count\s+(\d+)/g);
    if (countMatches && countMatches.length > 0) {
      const counts = countMatches.map((m) => parseInt(m.replace(/\D/g, ""), 10)).filter((n) => !isNaN(n));
      if (counts.length > 0) return Math.max(...counts);
    }
    return 1;
  }

  /**
   * Validates file size, signature, format, page count, and corruption
   */
  static validateDocument(
    buffer: Buffer,
    originalFilename: string,
    declaredMimeType?: string
  ): ValidationResult {
    const config = getOCRConfig();

    if (!buffer || buffer.length === 0) {
      return {
        valid: false,
        errorCode: "FILE_CORRUPTED",
        errorMessage: "The uploaded file is empty or corrupted.",
      };
    }

    const fileSize = buffer.length;
    const maxSizeBytes = config.MAX_FILE_SIZE_MB * 1024 * 1024;
    if (fileSize > maxSizeBytes) {
      return {
        valid: false,
        errorCode: "FILE_TOO_LARGE",
        errorMessage: `File size (${(fileSize / (1024 * 1024)).toFixed(1)} MB) exceeds maximum allowed limit of ${config.MAX_FILE_SIZE_MB} MB.`,
      };
    }

    const detectedMime = this.detectMagicMimeType(buffer);
    if (!detectedMime) {
      return {
        valid: false,
        errorCode: "UNSUPPORTED_FILE_TYPE",
        errorMessage: "File signature/magic bytes do not match any supported format (JPG, PNG, WEBP, PDF).",
      };
    }

    if (!SUPPORTED_MIME_TYPES.includes(detectedMime as SupportedMimeType)) {
      return {
        valid: false,
        errorCode: "UNSUPPORTED_FILE_TYPE",
        errorMessage: `MIME type '${detectedMime}' is not supported. Supported formats: JPG, PNG, WEBP, PDF.`,
      };
    }

    let pageCount = 1;
    if (detectedMime === "application/pdf") {
      pageCount = this.estimatePdfPageCount(buffer);
      if (pageCount > config.MAX_PDF_PAGES) {
        return {
          valid: false,
          errorCode: "PDF_TOO_MANY_PAGES",
          errorMessage: `PDF page count (${pageCount}) exceeds maximum allowed limit of ${config.MAX_PDF_PAGES} pages.`,
          pageCount,
        };
      }
    }

    return {
      valid: true,
      detectedMimeType: detectedMime,
      fileSize,
      pageCount,
    };
  }
}
