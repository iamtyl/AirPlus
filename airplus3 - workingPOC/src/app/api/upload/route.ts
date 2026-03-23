import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";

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

    // Convert File to buffer
    const buffer = Buffer.from(await file.arrayBuffer());

    // Create submissions directory if it doesn't exist
    const submissionsDir = join(process.cwd(), "submissions");
    if (!existsSync(submissionsDir)) {
      await mkdir(submissionsDir, { recursive: true });
    }

    // Save the file
    const filePath = join(submissionsDir, file.name);
    await writeFile(filePath, buffer);

    return NextResponse.json(
      { message: "File uploaded successfully", path: filePath },
      { status: 200 }
    );
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { message: "Failed to upload file" },
      { status: 500 }
    );
  }
}
