/**
 * Production-Grade Document Processing & OCR Configuration
 * All limits and parameters are environment configurable with safe defaults.
 */

export interface DocumentOCRConfig {
  MAX_FILE_SIZE_MB: number;
  MAX_PDF_PAGES: number;
  MAX_IMAGE_WIDTH: number;
  MAX_IMAGE_HEIGHT: number;
  OCR_TIMEOUT_MS: number;
  OCR_MAX_RETRIES: number;
  OCR_CONCURRENCY: number;
  STALE_JOB_THRESHOLD_MS: number;
}

export function getOCRConfig(): DocumentOCRConfig {
  return {
    MAX_FILE_SIZE_MB: Number(process.env.MAX_FILE_SIZE_MB || 25),
    MAX_PDF_PAGES: Number(process.env.MAX_PDF_PAGES || 100),
    MAX_IMAGE_WIDTH: Number(process.env.MAX_IMAGE_WIDTH || 4096),
    MAX_IMAGE_HEIGHT: Number(process.env.MAX_IMAGE_HEIGHT || 4096),
    OCR_TIMEOUT_MS: Number(process.env.OCR_TIMEOUT_MS || 30000),
    OCR_MAX_RETRIES: Number(process.env.OCR_MAX_RETRIES || 3),
    OCR_CONCURRENCY: Number(process.env.OCR_CONCURRENCY || 3),
    STALE_JOB_THRESHOLD_MS: Number(process.env.STALE_JOB_THRESHOLD_MS || 15 * 60 * 1000), // 15 minutes
  };
}

export const SUPPORTED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export type SupportedMimeType = (typeof SUPPORTED_MIME_TYPES)[number];
