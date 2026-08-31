import { Route } from "@/lib/framework/decorators/route";
import { Service } from "@/lib/framework/decorators/service";
import { ok, fail } from "@/lib/utils/response";
import type { Ctx } from "@/lib/framework/ctx";
import { isAuthError } from "@/lib/utils/auth-middleware";
import { DocumentValidator } from "./document-validator";
import { DocumentOCRService, StructuredOCRPageResult, StructuredExtractedFields } from "./document-ocr.service";
import { FileResolver, DocumentSourceType } from "./file-resolver";
import { getOCRConfig } from "./document-ocr.config";
import * as fs from "fs";
import * as path from "path";

export type DocumentStatus =
  | "uploaded"
  | "queued"
  | "processing"
  | "extracting"
  | "quality_check"
  | "completed"
  | "retrying"
  | "failed"
  | "cancelled";

export interface DocumentRecord {
  document_id: string;
  user_id: string;
  source_type: DocumentSourceType;
  content_hash: string;
  extraction_version: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  storage_path: string;
  status: DocumentStatus;
  processing_method: string | null;
  total_pages: number | null;
  processed_pages: number;
  failed_pages: number;
  attempt_count: number;
  extracted_text_path: string | null;
  error_code: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
  pages?: StructuredOCRPageResult[];
}

@Service()
export class DocumentProcessorService {
  private static inMemoryDocs: Map<string, DocumentRecord> = new Map();
  private static isWatchdogRunning: boolean = false;

  constructor() {
    DocumentProcessorService.initWatchdog();
  }

  /**
   * Initializes stale job crash recovery watchdog
   */
  public static initWatchdog() {
    if (this.isWatchdogRunning) return;
    this.isWatchdogRunning = true;

    setInterval(() => {
      this.recoverStaleJobs();
    }, 60000);
  }

  /**
   * Finds and resumes stale/interrupted document processing jobs
   */
  public static async recoverStaleJobs() {
    const config = getOCRConfig();
    const now = Date.now();

    for (const [id, doc] of this.inMemoryDocs.entries()) {
      if (doc.status === "processing" || doc.status === "extracting") {
        const lastUpdated = new Date(doc.updated_at).getTime();
        if (now - lastUpdated > config.STALE_JOB_THRESHOLD_MS) {
          console.warn(`[Watchdog] Stale document job detected: ${id}. Resuming from page ${doc.processed_pages + 1}...`);
          doc.status = "retrying";
          doc.attempt_count += 1;
          doc.updated_at = new Date().toISOString();
          this.processDocumentAsync(id).catch((err) => {
            console.error(`[Watchdog] Failed to resume job ${id}:`, err);
          });
        }
      }
    }
  }

  /**
   * Ensures storage directory exists for document artifacts
   */
  private static getStorageDir(documentId: string, subfolder: "original" | "processed" | "extraction"): string {
    const baseDir = path.join(process.cwd(), "storage", "documents", documentId, subfolder);
    if (!fs.existsSync(baseDir)) {
      fs.mkdirSync(baseDir, { recursive: true });
    }
    return baseDir;
  }

  /**
   * Helper to check document access permissions
   */
  private static checkDocumentAccess(doc: DocumentRecord, requestingUserId: string): boolean {
    if (!requestingUserId || requestingUserId === "admin" || requestingUserId === "system") return true;
    return doc.user_id === requestingUserId || doc.user_id === "user_guest";
  }

  /**
   * Universal Ingestion Endpoint: POST /api/documents/ingest
   * Supports Chat upload, Admin upload, Existing Storage paths, Webhooks, and Remote URLs.
   */
  @Route("post", "/documents/ingest")
  async ingestDocument(c: Ctx) {
    try {
      const body = await c.req.json().catch(async () => {
        const parsed = await c.req.parseBody();
        return parsed;
      });

      const userId = (body.user_id as string) || "user_guest";
      const sourceType: DocumentSourceType = (body.source_type as DocumentSourceType) || "chat_upload";
      let buffer: Buffer | null = null;
      let filename = (body.filename as string) || "ingested_document.pdf";
      let declaredMime = body.mime_type as string | undefined;

      // 1. Ingestion via Direct File Attachment
      if (body.file && typeof body.file === "object") {
        const fileObj = body.file as File | any;
        filename = fileObj.name || filename;
        declaredMime = fileObj.type || declaredMime;
        const arrayBuf = await fileObj.arrayBuffer();
        buffer = Buffer.from(arrayBuf);
      }
      // 2. Ingestion via Existing Storage Path
      else if (body.storage_path && typeof body.storage_path === "string") {
        const res = FileResolver.resolveLocalFile(body.storage_path);
        if (!res.success) {
          return fail(c, res.errorMessage || "Could not resolve storage file.", 404);
        }
        buffer = res.buffer!;
        filename = path.basename(body.storage_path);
      }
      // 3. Ingestion via Remote URL
      else if (body.url && typeof body.url === "string") {
        const res = await FileResolver.resolveRemoteUrl(body.url);
        if (!res.success) {
          return fail(c, res.errorMessage || "Remote URL resolution failed.", 400);
        }
        buffer = res.buffer!;
        declaredMime = res.mimeType || declaredMime;
      }

      if (!buffer || buffer.length === 0) {
        return fail(c, "No valid file data, storage path, or URL provided.", 400);
      }

      // Validate file size, magic bytes, format, and corruption
      const valResult = DocumentValidator.validateDocument(buffer, filename, declaredMime);
      if (!valResult.valid) {
        return fail(c, valResult.errorMessage || "Document validation failed.", 422);
      }

      const contentHash = FileResolver.computeContentHash(buffer);

      // Deduplication Check: Reuse existing extraction if identical content_hash already completed
      for (const [existingId, existingDoc] of DocumentProcessorService.inMemoryDocs.entries()) {
        if (existingDoc.content_hash === contentHash && existingDoc.status === "completed") {
          console.log(`[Universal Ingestion] Deduplication match for content hash ${contentHash}. Reusing ${existingId}.`);
          return ok(c, {
            success: true,
            document_id: existingId,
            status: "completed",
            deduplicated: true,
            total_pages: existingDoc.total_pages,
            message: "Existing processed document found. Reusing structured extraction.",
          }, 200);
        }
      }

      const documentId = "doc_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7);
      const originalDir = DocumentProcessorService.getStorageDir(documentId, "original");
      const storagePath = path.join(originalDir, filename);

      fs.writeFileSync(storagePath, buffer);

      const now = new Date().toISOString();
      const docRecord: DocumentRecord = {
        document_id: documentId,
        user_id: userId,
        source_type: sourceType,
        content_hash: contentHash,
        extraction_version: "ocr-v2",
        original_filename: filename,
        mime_type: valResult.detectedMimeType || declaredMime || "application/pdf",
        file_size: valResult.fileSize || buffer.length,
        storage_path: storagePath,
        status: "uploaded",
        processing_method: valResult.detectedMimeType === "application/pdf" ? "pdf_router" : "image_vision",
        total_pages: valResult.pageCount || 1,
        processed_pages: 0,
        failed_pages: 0,
        attempt_count: 0,
        extracted_text_path: null,
        error_code: null,
        error_message: null,
        created_at: now,
        updated_at: now,
        pages: [],
      };

      DocumentProcessorService.inMemoryDocs.set(documentId, docRecord);

      // Trigger background processing asynchronously without blocking HTTP response
      setImmediate(() => {
        DocumentProcessorService.processDocumentAsync(documentId).catch((err) => {
          console.error(`Unhandled error processing document ${documentId}:`, err);
        });
      });

      return ok(c, {
        success: true,
        document_id: documentId,
        source_type: sourceType,
        status: "uploaded",
        total_pages: docRecord.total_pages,
        message: "Document ingested successfully. Background processing started.",
      }, 201);
    } catch (e) {
      if (isAuthError(e)) return e.response;
      return fail(c, "Internal server error during document ingestion.", 500);
    }
  }

  /**
   * Fast Upload Endpoint Alias: POST /api/documents/upload
   */
  @Route("post", "/documents/upload")
  async uploadDocument(c: Ctx) {
    return this.ingestDocument(c);
  }

  /**
   * Poll Processing Progress Route: GET /api/documents/:id/status
   */
  @Route("get", "/documents/:id/status")
  async getDocumentStatus(c: Ctx) {
    try {
      const id = c.req.param("id");
      const requestingUserId = c.req.query("user_id") || "user_guest";
      const doc = DocumentProcessorService.inMemoryDocs.get(id);

      if (!doc) {
        return fail(c, "Document record not found.", 404);
      }

      if (!DocumentProcessorService.checkDocumentAccess(doc, requestingUserId)) {
        return fail(c, "Access denied to document.", 403);
      }

      return ok(c, {
        document_id: doc.document_id,
        source_type: doc.source_type,
        original_filename: doc.original_filename,
        status: doc.status,
        total_pages: doc.total_pages,
        processed_pages: doc.processed_pages,
        failed_pages: doc.failed_pages,
        attempt_count: doc.attempt_count,
        error_code: doc.error_code,
        error_message: doc.error_message,
        created_at: doc.created_at,
        updated_at: doc.updated_at,
      });
    } catch (e) {
      return fail(c, "Internal server error.", 500);
    }
  }

  /**
   * Retrieve Extraction Results Route: GET /api/documents/:id/extraction
   */
  @Route("get", "/documents/:id/extraction")
  async getDocumentExtraction(c: Ctx) {
    try {
      const id = c.req.param("id");
      const requestingUserId = c.req.query("user_id") || "user_guest";
      const doc = DocumentProcessorService.inMemoryDocs.get(id);

      if (!doc) {
        return fail(c, "Document record not found.", 404);
      }

      if (!DocumentProcessorService.checkDocumentAccess(doc, requestingUserId)) {
        return fail(c, "Access denied to document.", 403);
      }

      if (doc.status !== "completed") {
        return fail(c, `Extraction not ready. Current status: ${doc.status}`, 409);
      }

      const consolidatedFields: StructuredExtractedFields = {};
      const fullTextParts: string[] = [];

      (doc.pages || []).forEach((p) => {
        if (p.text) fullTextParts.push(`--- Page ${p.page_number} ---\n` + p.text);
        if (p.fields) {
          Object.assign(consolidatedFields, p.fields);
        }
      });

      return ok(c, {
        document_id: doc.document_id,
        filename: doc.original_filename,
        source_type: doc.source_type,
        status: doc.status,
        total_pages: doc.total_pages,
        processed_pages: doc.processed_pages,
        full_text: fullTextParts.join("\n\n"),
        fields: consolidatedFields,
        pages: doc.pages,
      });
    } catch (e) {
      return fail(c, "Internal server error.", 500);
    }
  }

  /**
   * Reprocess Document Route: POST /api/documents/:id/reprocess
   */
  @Route("post", "/documents/:id/reprocess")
  async reprocessDocument(c: Ctx) {
    try {
      const id = c.req.param("id");
      const doc = DocumentProcessorService.inMemoryDocs.get(id);

      if (!doc) {
        return fail(c, "Document record not found.", 404);
      }

      doc.status = "queued";
      doc.processed_pages = 0;
      doc.pages = [];
      doc.error_code = null;
      doc.error_message = null;
      doc.updated_at = new Date().toISOString();

      setImmediate(() => {
        DocumentProcessorService.processDocumentAsync(id).catch((err) => {
          console.error(`Unhandled error reprocessing document ${id}:`, err);
        });
      });

      return ok(c, {
        success: true,
        document_id: id,
        status: "queued",
        message: "Document queued for reprocessing.",
      }, 200);
    } catch (e) {
      return fail(c, "Internal server error during reprocessing.", 500);
    }
  }

  /**
   * Core Background Worker: Processes document page-by-page with incremental persistence
   */
  public static async processDocumentAsync(documentId: string): Promise<void> {
    const doc = this.inMemoryDocs.get(documentId);
    if (!doc) return;

    try {
      doc.status = "processing";
      doc.updated_at = new Date().toISOString();

      const buffer = fs.readFileSync(doc.storage_path);
      const totalPages = doc.total_pages || 1;
      const extractionDir = this.getStorageDir(documentId, "extraction");

      doc.status = "extracting";
      doc.updated_at = new Date().toISOString();

      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        const pageFilePath = path.join(extractionDir, `page-${String(pageNum).padStart(3, "0")}.json`);
        if (fs.existsSync(pageFilePath)) {
          try {
            const pageData: StructuredOCRPageResult = JSON.parse(fs.readFileSync(pageFilePath, "utf8"));
            if (pageData.processing_status === "completed") {
              if (!doc.pages?.some((p) => p.page_number === pageNum)) {
                doc.pages = doc.pages || [];
                doc.pages.push(pageData);
                doc.processed_pages += 1;
              }
              continue;
            }
          } catch (err) {}
        }

        let pageResult: StructuredOCRPageResult | null = null;
        if (doc.mime_type === "application/pdf") {
          pageResult = await DocumentOCRService.extractTextFromPdfPage(buffer, pageNum);
        }

        if (!pageResult) {
          pageResult = await DocumentOCRService.processVisionOCR(buffer, doc.mime_type, pageNum);
        }

        fs.writeFileSync(pageFilePath, JSON.stringify(pageResult, null, 2));

        doc.pages = doc.pages || [];
        const existingIdx = doc.pages.findIndex((p) => p.page_number === pageNum);
        if (existingIdx >= 0) {
          doc.pages[existingIdx] = pageResult;
        } else {
          doc.pages.push(pageResult);
          doc.processed_pages += 1;
        }

        doc.updated_at = new Date().toISOString();
      }

      doc.status = "quality_check";
      doc.updated_at = new Date().toISOString();

      const fullText = (doc.pages || []).map((p) => p.text).join(" ");
      const overallQuality = DocumentOCRService.evaluateQuality(fullText, {});

      const finalPath = path.join(extractionDir, "final.json");
      fs.writeFileSync(
        finalPath,
        JSON.stringify(
          {
            document_id: doc.document_id,
            filename: doc.original_filename,
            source_type: doc.source_type,
            content_hash: doc.content_hash,
            total_pages: doc.total_pages,
            overall_quality: overallQuality,
            pages: doc.pages,
          },
          null,
          2
        )
      );

      doc.extracted_text_path = finalPath;
      doc.status = "completed";
      doc.updated_at = new Date().toISOString();
      console.log(`[Document Processor] Document ${documentId} completed successfully (${doc.processed_pages}/${doc.total_pages} pages).`);
    } catch (err: any) {
      console.error(`[Document Processor] Fatal error processing ${documentId}:`, err);
      doc.status = "failed";
      doc.error_code = "PROCESSING_FAILED";
      doc.error_message = err?.message || "Document processing encountered an unhandled error.";
      doc.updated_at = new Date().toISOString();
    }
  }
}
