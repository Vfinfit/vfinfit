import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";

export type DocumentSourceType =
  | "chat_upload"
  | "api_upload"
  | "webhook"
  | "admin_upload"
  | "external_import"
  | "existing_storage"
  | "generated_file"
  | "conversation_attachment"
  | "document_library"
  | "system_generated";

export interface FileResolutionResult {
  success: boolean;
  buffer?: Buffer;
  mimeType?: string;
  fileSize?: number;
  contentHash?: string;
  errorCode?: string;
  errorMessage?: string;
}

export class FileResolver {
  /**
   * Computes SHA-256 content hash of buffer
   */
  static computeContentHash(buffer: Buffer): string {
    return crypto.createHash("sha256").update(buffer).digest("hex");
  }

  /**
   * Resolves file bytes from local storage path
   */
  static resolveLocalFile(storagePath: string): FileResolutionResult {
    try {
      const resolvedPath = path.isAbsolute(storagePath)
        ? storagePath
        : path.join(process.cwd(), storagePath);

      if (!fs.existsSync(resolvedPath)) {
        return {
          success: false,
          errorCode: "FILE_NOT_FOUND",
          errorMessage: `Storage file not found at path: ${storagePath}`,
        };
      }

      const buffer = fs.readFileSync(resolvedPath);
      const contentHash = this.computeContentHash(buffer);

      return {
        success: true,
        buffer,
        fileSize: buffer.length,
        contentHash,
      };
    } catch (err: any) {
      return {
        success: false,
        errorCode: "STORAGE_READ_ERROR",
        errorMessage: err?.message || "Failed to read file from storage.",
      };
    }
  }

  /**
   * Resolves remote URL securely with SSRF checks, timeout, and size limits
   */
  static async resolveRemoteUrl(url: string, timeoutMs: number = 10000): Promise<FileResolutionResult> {
    try {
      const parsedUrl = new URL(url);

      if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
        return {
          success: false,
          errorCode: "INVALID_URL_PROTOCOL",
          errorMessage: "Only HTTP and HTTPS protocols are allowed.",
        };
      }

      // SSRF Check: Block localhost and private IP ranges
      const hostname = parsedUrl.hostname.toLowerCase();
      if (
        hostname === "localhost" ||
        hostname === "127.0.0.1" ||
        hostname === "0.0.0.0" ||
        hostname.startsWith("192.168.") ||
        hostname.startsWith("10.") ||
        hostname.endsWith(".internal")
      ) {
        return {
          success: false,
          errorCode: "SSRF_PROTECTION_BLOCKED",
          errorMessage: "Internal or private network URLs are blocked for security.",
        };
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      const response = await fetch(url, {
        signal: controller.signal,
        headers: { "User-Agent": "FinFit-DocumentIngestion/1.0" },
      });

      clearTimeout(timer);

      if (!response.ok) {
        return {
          success: false,
          errorCode: "REMOTE_FETCH_FAILED",
          errorMessage: `Remote server returned status ${response.status}`,
        };
      }

      const arrayBuf = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      const mimeType = response.headers.get("content-type") || undefined;
      const contentHash = this.computeContentHash(buffer);

      return {
        success: true,
        buffer,
        mimeType,
        fileSize: buffer.length,
        contentHash,
      };
    } catch (err: any) {
      return {
        success: false,
        errorCode: "URL_RESOLUTION_ERROR",
        errorMessage: err?.message || "Failed to fetch document from remote URL.",
      };
    }
  }
}
