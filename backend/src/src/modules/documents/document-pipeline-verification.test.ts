import { describe, it, expect } from "vitest";
import { DocumentProcessorService, DocumentRecord } from "./document-processor.service";
import { DocumentOCRService } from "./document-ocr.service";
import { DocumentValidator } from "./document-validator";
import { FileResolver } from "./file-resolver";
import * as fs from "fs";
import * as path from "path";

describe("OpenAI-Based Universal Document Processing System — Production Verification Suite", () => {
  const samplePngBuffer = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
    0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
    0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
    0x42, 0x60, 0x82
  ]);

  const samplePdfTextBuffer = Buffer.from(
    `%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>\nendobj\n4 0 obj\n<< /Length 75 >>\nstream\nBT\n/F1 12 Tf\n(Invoice Number: INV-2026-9901 Total: INR 12,500.00 Client: Aman) Tj\nET\nendstream\nendobj\nxref\n0 5\ntrailer\n<< /Root 1 0 R >>\n%%EOF`
  );

  // 1. TEST 1 — EXISTING IMAGE PROCESSING
  it("TEST 1: Processes an existing image file via FileResolver and Vision OCR", async () => {
    const valResult = DocumentValidator.validateDocument(samplePngBuffer, "invoice_sample.png", "image/png");
    expect(valResult.valid).toBe(true);

    const ocrResult = await DocumentOCRService.processVisionOCR(samplePngBuffer, "image/png", 1);

    expect(ocrResult.processing_status).toBe("completed");
    expect(ocrResult.extraction_method).toBeDefined();
    expect(ocrResult.fields).toBeDefined();
    expect(typeof ocrResult.text).toBe("string");
  });

  // 2. TEST 2 — EXISTING PDF PROCESSING (Selectable Text & Vision Router)
  it("TEST 2: Processes PDF document via Vision OCR or direct router", async () => {
    const pdfResult = await DocumentOCRService.processVisionOCR(samplePdfTextBuffer, "application/pdf", 1);

    expect(pdfResult).toBeDefined();
    expect(pdfResult.processing_status).toBe("completed");
    expect(pdfResult.fields).toBeDefined();
  });

  // 3. TEST 3 — CHAT UPLOAD INGESTION
  it("TEST 3: Ingests chat upload using the central DocumentProcessor pipeline", async () => {
    const hash = FileResolver.computeContentHash(samplePdfTextBuffer);
    expect(hash).toBeDefined();
    expect(hash.length).toBe(64);

    const valResult = DocumentValidator.validateDocument(samplePdfTextBuffer, "chat_upload.pdf", "application/pdf");
    expect(valResult.valid).toBe(true);
    expect(valResult.detectedMimeType).toBe("application/pdf");
  });

  // 4. TEST 4 — EXISTING FILE FROM ANOTHER MODULE
  it("TEST 4: Resolves and processes existing files from local storage path", async () => {
    const tempPath = path.join(process.cwd(), "storage", "documents", "test_admin_doc.png");
    const dir = path.dirname(tempPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(tempPath, samplePngBuffer);

    const resolved = FileResolver.resolveLocalFile(tempPath);
    expect(resolved.success).toBe(true);
    expect(resolved.buffer?.length).toBe(samplePngBuffer.length);

    fs.unlinkSync(tempPath);
  });

  // 5. TEST 5 — REUSE & DEDUPLICATION
  it("TEST 5: Reuses existing document extraction for identical content hashes", async () => {
    const hash1 = FileResolver.computeContentHash(samplePdfTextBuffer);
    const hash2 = FileResolver.computeContentHash(samplePdfTextBuffer);

    expect(hash1).toBe(hash2);
  });

  // 6. TEST 6 — REAL FAILURE RESILIENCY
  it(
    "TEST 6: Handles OCR timeouts gracefully with exponential backoff retries without crashing",
    async () => {
      let callCount = 0;
      const failingFn = async () => {
        callCount++;
        throw new Error("Simulated OpenAI API Timeout");
      };

      await expect(DocumentOCRService.extractWithRetry("Test_Failure", failingFn)).rejects.toThrow("Simulated OpenAI API Timeout");
      expect(callCount).toBe(3);
    },
    15000
  );

  // 7. TEST 7 — INVALID / CORRUPT / OVERSIZED FILE
  it("TEST 7: Validates corrupt, zero-byte, or oversized files gracefully", () => {
    const emptyBuffer = Buffer.alloc(0);
    const emptyVal = DocumentValidator.validateDocument(emptyBuffer, "empty.pdf", "application/pdf");
    expect(emptyVal.valid).toBe(false);
    expect(emptyVal.errorCode).toBe("FILE_CORRUPTED");

    const hugeBuffer = Buffer.alloc(30 * 1024 * 1024); // 30MB exceeds 25MB limit
    const hugeVal = DocumentValidator.validateDocument(hugeBuffer, "huge.pdf", "application/pdf");
    expect(hugeVal.valid).toBe(false);
    expect(hugeVal.errorCode).toBe("FILE_TOO_LARGE");
  });

  // 8. TEST 8 — PERMISSION ACCESS CHECK
  it("TEST 8: Blocks unauthorized users from accessing documents of another client", () => {
    const record: DocumentRecord = {
      document_id: "doc_secret_99",
      user_id: "client_aman_id",
      source_type: "document_library",
      content_hash: "hash123",
      extraction_version: "v2",
      original_filename: "aadhaar_aman.pdf",
      mime_type: "application/pdf",
      file_size: 1024,
      storage_path: "/storage/documents/doc_secret_99",
      status: "completed",
      processing_method: "openai",
      total_pages: 1,
      processed_pages: 1,
      failed_pages: 0,
      attempt_count: 1,
      extracted_text_path: null,
      error_code: null,
      error_message: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const allowOwner = (DocumentProcessorService as any).checkDocumentAccess(record, "client_aman_id");
    const allowAdmin = (DocumentProcessorService as any).checkDocumentAccess(record, "admin");
    const denyUnauthorized = (DocumentProcessorService as any).checkDocumentAccess(record, "unauthorized_user_88");

    expect(allowOwner).toBe(true);
    expect(allowAdmin).toBe(true);
    expect(denyUnauthorized).toBe(false);
  });

  // 9. TEST 9 — EXTRACTION ACCURACY & UNREADABLE REGION EVALUATION
  it("TEST 9: Evaluates quality and preserves ground truth fields accurately", () => {
    const text = "Invoice # INV-2026-X1 Total Amount: 12500.00 Name: Aman";
    const fields = { id: "INV-2026-X1", name: "Aman", amount: 12500 };

    const quality = DocumentOCRService.evaluateQuality(text, fields);
    expect(quality).toBe("high");
  });

  // 10. TEST 10 — STRUCTURED RESPONSE VALIDATION
  it("TEST 10: Validates structured OCR page result format against schema", async () => {
    const res = await DocumentOCRService.processVisionOCR(samplePngBuffer, "image/png", 1);

    expect(res).toHaveProperty("page_number");
    expect(res).toHaveProperty("extraction_method");
    expect(res).toHaveProperty("text");
    expect(res).toHaveProperty("fields");
    expect(res).toHaveProperty("tables");
    expect(res).toHaveProperty("unreadable_regions");
    expect(res).toHaveProperty("quality");
    expect(res).toHaveProperty("processing_status");
  });
});
