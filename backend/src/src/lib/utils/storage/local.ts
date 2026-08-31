import { writeFile, unlink, mkdir } from "fs/promises"
import { existsSync } from "fs"
import path from "path"

const UPLOAD_DIR = process.env.LOCAL_UPLOAD_DIR || path.join(process.cwd(), ".uploads")

async function ensureDir() {
    if (!existsSync(UPLOAD_DIR)) await mkdir(UPLOAD_DIR, { recursive: true })
}

export async function putObject(key: string, body: Buffer, _contentType: string): Promise<void> {
    await ensureDir()
    await writeFile(path.join(UPLOAD_DIR, key), body)
}

export async function deleteObject(key: string): Promise<void> {
    const filePath = path.join(UPLOAD_DIR, key)
    if (existsSync(filePath)) await unlink(filePath)
}

export async function signedUrl(key: string, _expiresInSec = 3600): Promise<string> {
    return `http://localhost:${process.env.PORT || 3001}/api/v1/uploads/${key}`
}

export async function presignedPutUrl(key: string, _contentType: string): Promise<string> {
    return `http://localhost:${process.env.PORT || 3001}/api/v1/uploads/${key}`
}
