import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

function getClient(): S3Client {
    return new S3Client({
        region: process.env.S3_REGION || process.env.AWS_REGION || "ap-south-1",
        credentials: {
            accessKeyId: process.env.S3_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID || "",
            secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY || "",
        },
        ...(process.env.S3_ENDPOINT ? { endpoint: process.env.S3_ENDPOINT, forcePathStyle: true } : {}),
    })
}

function bucket(): string {
    return process.env.S3_BUCKET_NAME || process.env.S3_BUCKET || ""
}

/** Uploads (or overwrites) an object in S3 at `key`. */
export async function putObject(key: string, body: Buffer, contentType: string): Promise<void> {
    await getClient().send(new PutObjectCommand({
        Bucket: bucket(),
        Key: key,
        Body: body,
        ContentType: contentType,
    }))
}

/** Deletes an object from S3. Non-existent keys are treated as success. */
export async function deleteObject(key: string): Promise<void> {
    await getClient().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }))
}

/** Returns a presigned GET URL valid for `expiresInSec` seconds. */
export async function signedUrl(key: string, expiresInSec = 3600): Promise<string> {
    return getSignedUrl(
        getClient(),
        new GetObjectCommand({ Bucket: bucket(), Key: key }),
        { expiresIn: expiresInSec },
    )
}

/** Returns a presigned PUT URL so clients can upload directly to S3. */
export async function presignedPutUrl(key: string, contentType: string, expiresInSec = 300): Promise<string> {
    return getSignedUrl(
        getClient(),
        new PutObjectCommand({ Bucket: bucket(), Key: key, ContentType: contentType }),
        { expiresIn: expiresInSec },
    )
}
