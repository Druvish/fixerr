"use client";

import { useCallback, useState } from "react";
import { Upload, FileText, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface FileUploadProps {
  onFileLoaded: (content: string, fileName: string) => void;
  isLoading: boolean;
}

export function FileUpload({ onFileLoaded, isLoading }: FileUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(
    (file: File) => {
      setError(null);

      if (!file.name.endsWith(".txt") && !file.name.endsWith(".chat")) {
        setError("Please upload a .txt or .chat file exported from WhatsApp");
        return;
      }

      if (file.size > 50 * 1024 * 1024) {
        setError("File size must be less than 50MB");
        return;
      }

      setFileName(file.name);

      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        if (content) {
          onFileLoaded(content, file.name);
        }
      };
      reader.onerror = () => {
        setError("Failed to read the file. Please try again.");
      };
      reader.readAsText(file);
    },
    [onFileLoaded]
  );

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFile(e.dataTransfer.files[0]);
      }
    },
    [handleFile]
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      e.preventDefault();
      if (e.target.files && e.target.files[0]) {
        handleFile(e.target.files[0]);
      }
    },
    [handleFile]
  );

  const clearFile = () => {
    setFileName(null);
    setError(null);
  };

  return (
    <div className="w-full max-w-xl mx-auto">
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 transition-all cursor-pointer",
          dragActive
            ? "border-primary bg-primary/5 scale-[1.02]"
            : "border-border hover:border-primary/50 hover:bg-secondary/50",
          isLoading && "pointer-events-none opacity-60"
        )}
      >
        <input
          type="file"
          accept=".txt,.chat"
          onChange={handleChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          disabled={isLoading}
          aria-label="Upload WhatsApp chat export file"
        />

        {fileName ? (
          <div className="flex flex-col items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg bg-primary/10 px-4 py-2">
              <FileText className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium text-foreground">
                {fileName}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  clearFile();
                }}
                className="ml-2 rounded-full p-1 hover:bg-secondary transition-colors"
                aria-label="Remove file"
              >
                <X className="h-3 w-3 text-muted-foreground" />
              </button>
            </div>
            {isLoading && (
              <p className="text-sm text-muted-foreground animate-pulse">
                Analyzing your chat...
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
              <Upload className="h-6 w-6 text-primary" />
            </div>
            <div className="text-center">
              <p className="text-base font-medium text-foreground">
                Drop your WhatsApp chat export here
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                or click to browse (.txt file, up to 50MB)
              </p>
            </div>
          </div>
        )}

        {error && (
          <p className="mt-3 text-sm text-destructive font-medium">{error}</p>
        )}
      </div>
    </div>
  );
}
