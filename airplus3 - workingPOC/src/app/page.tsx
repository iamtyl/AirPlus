"use client";

import Image from "next/image";
import { useState, useRef } from "react";
import airhopLogo from "@/assets/AirhopLogo-light.png";

const MAX_FILE_SIZE = 300 * 1024 * 1024; // 300MB
const ALLOWED_EXTENSIONS = [
  ".docx", ".xlsx", ".pptx", ".ics", ".vcs", ".vcf",
  ".htm", ".html", ".pdf", ".txt", ".csv", ".xml",
  ".jpg", ".bmp", ".png", ".tiff", ".tif",
  ".mp3", ".wav", ".mp4", ".avi", ".mov", ".wmv", ".m4v", ".flv"
];

function isValidFile(file: File): { valid: boolean; message?: string } {
  const ext = file.name.toLowerCase().substring(file.name.lastIndexOf("."));
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return {
      valid: false,
      message: `File type "${ext}" is not allowed. Allowed types: ${ALLOWED_EXTENSIONS.join(", ")}`
    };
  }
  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      message: `File size exceeds 300MB limit. Current size: ${(file.size / (1024 * 1024)).toFixed(2)}MB`
    };
  }
  return { valid: true };
}

export default function Home() {
  const [files, setFiles] = useState<File[]>([]);
  const [uploadStatus, setUploadStatus] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [errors, setErrors] = useState<string[]>([]);
  const [uploadResults, setUploadResults] = useState<{ name: string; success: boolean }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      const validationErrors: string[] = [];
      const validFiles: File[] = [];

      newFiles.forEach((file) => {
        const result = isValidFile(file);
        if (result.valid) {
          validFiles.push(file);
        } else if (result.message) {
          validationErrors.push(result.message);
        }
      });

      setFiles((prev) => [...prev, ...validFiles]);
      setErrors(validationErrors);
      setUploadResults([]);
      setUploadStatus("idle");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      const newFiles = Array.from(e.dataTransfer.files);
      const validationErrors: string[] = [];
      const validFiles: File[] = [];

      newFiles.forEach((file) => {
        const result = isValidFile(file);
        if (result.valid) {
          validFiles.push(file);
        } else if (result.message) {
          validationErrors.push(result.message);
        }
      });

      setFiles((prev) => [...prev, ...validFiles]);
      setErrors(validationErrors);
      setUploadResults([]);
      setUploadStatus("idle");
    }
  };

  const handleUpload = async () => {
    if (files.length === 0) return;

    setUploadStatus("uploading");
    setErrors([]);
    setUploadResults([]);

    const results: { name: string; success: boolean }[] = [];

    for (const file of files) {
      const formData = new FormData();
      formData.append("file", file);

      try {
        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (response.ok) {
          results.push({ name: file.name, success: true });
        } else {
          const errorData = await response.json();
          results.push({ name: file.name, success: false });
        }
      } catch (error) {
        results.push({ name: file.name, success: false });
      }
    }

    setUploadResults(results);
    if (results.every((r) => r.success)) {
      setFiles([]);
    }
    setUploadStatus(results.every((r) => r.success) ? "success" : "error");
  };

  const clearFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes >= 1024 * 1024 * 1024) {
      return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="flex min-h-screen flex-col bg-linear-to-br from-blue-50 via-white to-purple-50">
      {/* Navbar */}
      <nav className="border-b border-zinc-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <Image
              src={airhopLogo}
              alt="Airhop Logo"
              width={40}
              height={40}
              className="h-10 w-10 object-contain"
            />
            <span className="text-xl font-bold tracking-tight text-zinc-900">
              SuperPlus3
            </span>
          </div>
          <div className="flex items-center gap-6">
            <span className="text-sm font-medium text-zinc-500">
              Internal File Upload Portal
            </span>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="mx-auto max-w-3xl w-full">
          {/* Header */}
          <div className="mb-10 text-center">
            <h1 className="mb-4 text-4xl font-extrabold tracking-tight text-zinc-900 sm:text-6xl">
              Upload Your Files
            </h1>
            <p className="text-lg leading-8 text-zinc-600">
              Securely submit files to our internal storage system. Your files are saved in the submissions folder.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-xs font-medium text-blue-700 ring-1 ring-blue-700/10">
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Max file size: 300MB | Accepted: {ALLOWED_EXTENSIONS.join(", ")}
            </div>
          </div>

          {/* Upload Card */}
          <div className="overflow-hidden rounded-2xl bg-white shadow-xl shadow-zinc-200/50 ring-1 ring-zinc-900/5">
            <div className="p-8">
              {/* File Drop Zone */}
              <div
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`
                  relative mb-8 cursor-pointer rounded-xl border-2 border-dashed transition-all duration-200
                  ${
                    uploadStatus === "success"
                      ? "border-green-500 bg-green-50"
                      : "border-zinc-300 hover:border-blue-500 hover:bg-blue-50/50 dark:border-zinc-700 dark:hover:bg-zinc-800/50"
                  }
                `}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  multiple
                  onChange={handleFileChange}
                />

                {files.length > 0 ? (
                  <div className="p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-zinc-900">
                        Files to Upload ({files.length})
                      </h3>
                      <span className="text-xs text-zinc-500">
                        Total size: {formatFileSize(files.reduce((sum, f) => sum + f.size, 0))}
                      </span>
                    </div>
                    <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
                      {files.map((file, index) => (
                        <div key={index} className="flex items-center gap-3 rounded-lg bg-zinc-50 p-3">
                          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                            </svg>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="truncate text-sm font-medium text-zinc-900">{file.name}</p>
                            <p className="text-xs text-zinc-500">{formatFileSize(file.size)}</p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              clearFile(index);
                            }}
                            className="rounded-full p-2 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-600"
                          >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="py-12 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                      <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                    </div>
                    <p className="text-sm text-zinc-600">
                      <span className="font-semibold text-blue-600">Click to upload</span> or drag and drop
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">Multiple files supported</p>
                  </div>
                )}
              </div>

              {/* Error Messages */}
              {errors.length > 0 && (
                <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700 ring-1 ring-red-700/10">
                  <div className="flex items-start gap-2">
                    <svg className="mt-0.5 h-5 w-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div className="space-y-1">
                      <p className="text-sm font-medium">Validation errors:</p>
                      <ul className="list-disc pl-5 text-xs">
                        {errors.map((error, index) => (
                          <li key={index}>{error}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Upload Results */}
              {uploadResults.length > 0 && (
                <div className={`mb-6 rounded-lg p-4 ring-1 ${uploadResults.every(r => r.success) ? "bg-green-50 text-green-700 ring-green-700/10" : "bg-red-50 text-red-700 ring-red-700/10"}`}>
                  <div className="flex items-center gap-2">
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={uploadResults.every(r => r.success) ? "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" : "M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"} />
                    </svg>
                    <p className="text-sm font-medium">
                      {uploadResults.every(r => r.success) ? "All files uploaded successfully!" : "Some files failed to upload."}
                    </p>
                  </div>
                  <div className="mt-3 space-y-1">
                    {uploadResults.map((result, index) => (
                      <div key={index} className="flex items-center justify-between text-xs">
                        <span>{result.name}</span>
                        <span className={result.success ? "text-green-600" : "text-red-600"}>
                          {result.success ? "Success" : "Failed"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Upload Button */}
              <button
                onClick={handleUpload}
                disabled={files.length === 0 || uploadStatus === "uploading"}
                className={`
                  w-full rounded-lg py-3.5 text-sm font-semibold text-white shadow-sm transition-all duration-200
                  ${
                    files.length === 0 || uploadStatus === "uploading"
                      ? "cursor-not-allowed bg-zinc-400 hover:bg-zinc-500"
                      : "bg-blue-600 hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-600/20 active:transform active:scale-[0.98]"
                  }
                `}
              >
                {uploadStatus === "uploading" ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Uploading...
                  </span>
                ) : (
                  `Upload ${files.length} File${files.length !== 1 ? "s" : ""}`
                )}
              </button>
            </div>

            {/* Card Footer */}
            <div className="border-t border-zinc-100 bg-zinc-50/50 px-6 py-4">
              <div className="flex items-center justify-between text-xs text-zinc-500">
                <span>Files are saved to: submissions/</span>
                <div className="flex items-center gap-2">
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Secure internal upload</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
          <p className="text-sm text-zinc-500">&copy; {new Date().getFullYear()} SuperPlus3. Internal use only.</p>
          <div className="flex items-center gap-6">
            <a href="#" className="text-sm text-zinc-500 hover:text-zinc-900">Privacy</a>
            <a href="#" className="text-sm text-zinc-500 hover:text-zinc-900">Terms</a>
            <a href="#" className="text-sm text-zinc-500 hover:text-zinc-900">Help</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
