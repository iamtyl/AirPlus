import { S3Client, PutObjectCommand, HeadBucketCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// AWS S3 Configuration from environment variables
const s3Config = {
  region: process.env.AWS_REGION || "us-east-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
  },
  // Optional: Use custom endpoint for development (e.g., LocalStack)
  ...(process.env.AWS_S3_ENDPOINT && { endpoint: process.env.AWS_S3_ENDPOINT }),
};

const s3Client = new S3Client(s3Config);

/**
 * Validates that the S3 bucket exists and is accessible
 */
export async function validateS3Bucket(): Promise<boolean> {
  const bucketName = process.env.AWS_S3_BUCKET_NAME;
  if (!bucketName) {
    console.warn("AWS_S3_BUCKET_NAME is not set in environment variables");
    return false;
  }

  try {
    await s3Client.send(
      new HeadBucketCommand({ Bucket: bucketName })
    );
    return true;
  } catch (error) {
    console.error("Failed to validate S3 bucket:", error);
    return false;
  }
}

/**
 * Uploads a file to AWS S3
 * @param fileBuffer - The file content as Buffer
 * @param fileName - The name to give the file in S3
 * @param contentType - Optional MIME type of the file
 * @returns Promise that resolves with the S3 object key
 */
export async function uploadToS3(
  fileBuffer: Buffer,
  fileName: string,
  contentType?: string
): Promise<string> {
  const bucketName = process.env.AWS_S3_BUCKET_NAME;

  if (!bucketName) {
    throw new Error("AWS_S3_BUCKET_NAME is not configured");
  }

  const params = {
    Bucket: bucketName,
    Key: fileName,
    Body: fileBuffer,
    ContentType: contentType || "application/octet-stream",
    // You can add ACL if needed: ACL: "private" | "public-read" | "public-read-write"
  };

  try {
    const command = new PutObjectCommand(params);
    await s3Client.send(command);
    return fileName; // Returns the object key
  } catch (error) {
    console.error("S3 upload error:", error);
    throw new Error(`Failed to upload file to S3: ${(error as Error).message}`);
  }
}

/**
 * Generates a presigned URL for S3 object access
 * @param key - The S3 object key
 * @param expiresIn - Expiration time in seconds (default: 3600)
 * @returns Promise that resolves with the presigned URL
 */
export async function getPresignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
  const bucketName = process.env.AWS_S3_BUCKET_NAME;
  if (!bucketName) {
    throw new Error("AWS_S3_BUCKET_NAME is not configured");
  }

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
  });

  return getSignedUrl(s3Client, command, { expiresIn });
}
