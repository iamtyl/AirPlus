import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";
import { uploadToS3, validateS3Bucket } from "@/lib/aws/s3Service";

/**
 * Uploads a file either to S3 (if configured) or to local filesystem
 */
async function uploadFile(file: File): Promise<{ success: boolean; path?: string; error?: string }> {
  const buffer = Buffer.from(await file.arrayBuffer());

  // Check if S3 is configured
  const isS3Configured = !!process.env.AWS_S3_BUCKET_NAME;

  if (isS3Configured) {
    try {
      // Validate bucket connectivity first
      const bucketValid = await validateS3Bucket();
      if (!bucketValid) {
        console.warn("S3 bucket validation failed, falling back to local storage");
        return await uploadToLocal(file, buffer);
      }

      // Upload to S3
      const key = await uploadToS3(buffer, file.name, file.type);
      return { success: true, path: `s3://${process.env.AWS_S3_BUCKET_NAME}/${key}` };
    } catch (error) {
      console.error("S3 upload failed, falling back to local storage:", error);
      // Fallback to local if S3 fails
      return await uploadToLocal(file, buffer);
    }
  } else {
    // No S3 configured, use local storage
    return await uploadToLocal(file, buffer);
  }
}

async function uploadToLocal(file: File, buffer: Buffer): Promise<{ success: boolean; path?: string; error?: string }> {
  try {
    // Create submissions directory if it doesn't exist
    const submissionsDir = join(process.cwd(), "submissions");
    if (!existsSync(submissionsDir)) {
      await mkdir(submissionsDir, { recursive: true });
    }

    // Save the file
    const filePath = join(submissionsDir, file.name);
    await writeFile(filePath, buffer);

    return { success: true, path: filePath };
  } catch (error) {
    console.error("Local upload error:", error);
    return { success: false, error: "Failed to save file locally" };
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { message: "No file provided" },
        { status: 400 }
      );
    }

    // Perform the upload
    const result = await uploadFile(file);

    if (result.success) {
      return NextResponse.json(
        { message: "File uploaded successfully", path: result.path },
        { status: 200 }
      );
    } else {
      return NextResponse.json(
        { message: result.error || "Failed to upload file" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { message: "Failed to upload file" },
      { status: 500 }
    );
  }
}
