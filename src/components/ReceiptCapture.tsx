import { useRef, useState } from "react";
import { Camera, Upload, X, Loader2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ReceiptCaptureProps {
  onImageCaptured: (file: File, preview: string) => void;
  isProcessing?: boolean;
  cameraLabel?: string;
  title?: string;
  processingLabel?: string;
}

type FileType = "image" | "pdf";

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const ReceiptCapture = ({ 
  onImageCaptured, 
  isProcessing, 
  cameraLabel = "Camera",
  title = "Capture Receipt",
  processingLabel = "Scanning receipt…"
}: ReceiptCaptureProps) => {
  const [preview, setPreview] = useState<string | null>(null);
  const [fileType, setFileType] = useState<FileType>("image");
  const [fileName, setFileName] = useState<string>("");
  const [fileSize, setFileSize] = useState<number>(0);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    const isImage = file.type.startsWith("image/");
    const isPDF = file.type === "application/pdf";
    
    if (!isImage && !isPDF) return;
    
    const url = URL.createObjectURL(file);
    setPreview(url);
    setFileType(isPDF ? "pdf" : "image");
    setFileName(file.name);
    setFileSize(file.size);
    onImageCaptured(file, url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const clearPreview = () => {
    setPreview(null);
    setFileName("");
    setFileSize(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  return (
    <div className="space-y-4">
      {preview ? (
        <div className="relative rounded-lg overflow-hidden border border-border animate-fade-in">
          {fileType === "image" ? (
            <img src={preview} alt="Receipt preview" className="w-full max-h-80 object-contain bg-muted" />
          ) : (
            <Card className="p-6 bg-muted">
              <div className="flex items-center gap-4">
                <div className="p-4 rounded-xl bg-primary/10">
                  <FileText className="h-10 w-10 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">{fileName}</p>
                  <p className="text-sm text-muted-foreground">{formatFileSize(fileSize)}</p>
                </div>
              </div>
            </Card>
          )}
          {isProcessing && (
            <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
              <div className="flex flex-col items-center gap-2 text-primary">
                <Loader2 className="h-8 w-8 animate-spin" />
                <span className="text-sm font-medium">{processingLabel}</span>
              </div>
            </div>
          )}
          {!isProcessing && (
            <button
              onClick={clearPreview}
              className="absolute top-2 right-2 p-1.5 rounded-full bg-foreground/70 text-background hover:bg-foreground/90 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      ) : (
        <div
          className={cn(
            "border-2 border-dashed rounded-xl p-8 text-center transition-colors",
            dragOver ? "border-primary bg-primary/5" : "border-border"
          )}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 rounded-2xl bg-primary/10">
              <Camera className="h-8 w-8 text-primary" />
            </div>
            <div>
              <p className="font-display font-semibold text-foreground">Capture Receipt</p>
              <p className="text-sm text-muted-foreground mt-1">
                Take a photo or upload an image/PDF
              </p>
            </div>
            <div className="flex gap-3 w-full max-w-xs">
              <Button
                onClick={() => cameraInputRef.current?.click()}
                className="flex-1"
                size="lg"
              >
                <Camera className="h-4 w-4 mr-2" />
                {cameraLabel}
              </Button>
              <Button
                onClick={() => fileInputRef.current?.click()}
                variant="outline"
                className="flex-1"
                size="lg"
              >
                <Upload className="h-4 w-4 mr-2" />
                Upload
              </Button>
            </div>
          </div>
        </div>
      )}

      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,application/pdf"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
};

export default ReceiptCapture;
