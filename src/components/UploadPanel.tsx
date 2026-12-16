import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  ArrowDown,
  FileImage,
  Loader2,
  ScanSearch,
  Trash2,
  Upload,
  ZoomIn,
  X,
} from 'lucide-react';

export interface UploadedImageItem {
  id: string;
  name: string;
  mimeType: string;
  base64: string;
  previewUrl: string;
  sizeBytes: number;
}

interface UploadPanelProps {
  images: UploadedImageItem[];
  onAddImages: (items: UploadedImageItem[]) => void;
  onRemoveImage: (id: string) => void;
  onMoveImage: (id: string, direction: 'up' | 'down') => void;
  onClearImages: () => void;
  onAnalyze: () => void;
  isAnalyzing: boolean;
  error: string | null;
  compact?: boolean;
}

function fileToBase64Item(file: File): Promise<UploadedImageItem> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error(`Failed to read ${file.name}`));
        return;
      }
      const commaIdx = result.indexOf(',');
      const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result;
      resolve({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: file.name,
        mimeType: file.type || 'image/png',
        base64,
        previewUrl: result,
        sizeBytes: file.size,
      });
    };
    reader.onerror = () => reject(new Error(`Could not load ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export const UploadPanel: React.FC<UploadPanelProps> = ({
  images,
  onAddImages,
  onRemoveImage,
  onMoveImage,
  onClearImages,
  onAnalyze,
  isAnalyzing,
  error,
  compact = false,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<UploadedImageItem | null>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const validFiles = Array.from(fileList).filter((f) =>
      ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(f.type)
    );
    if (validFiles.length === 0) return;
    const items = await Promise.all(validFiles.slice(0, 10 - images.length).map(fileToBase64Item));
    onAddImages(items);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-lg">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Report Screenshots
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Upload 1 to 10 sequential PNG or JPG pages for automatic template detection
          </p>
        </div>
        {images.length > 0 && (
          <button
            type="button"
            onClick={onClearImages}
            disabled={isAnalyzing}
            className="text-xs font-medium text-slate-600 hover:text-red-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            Clear queue
          </button>
        )}
      </div>

      <div className="p-5 space-y-4">
        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`border border-dashed rounded-lg transition-colors cursor-pointer text-center ${
            compact ? 'px-4 py-5' : 'px-6 py-8'
          } ${
            isDragging
              ? 'border-slate-900 bg-slate-50'
              : 'border-slate-300 hover:border-slate-500 hover:bg-slate-50/70'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            className="hidden"
            onChange={(e) => {
              void handleFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <div className="mx-auto w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 mb-3">
            <Upload className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-slate-900">
            Drop PNG or JPG report screenshots here, or browse files
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Supports multi-page Format A agent summaries, Format B (ThinhNam), and Format C (ឆ្នោតVN)
          </p>
        </div>

        {/* Uploaded queue */}
        {images.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                Queued pages ({images.length}) · Ordered top to bottom
              </span>
              <span className="font-mono-tabular">
                {(images.reduce((acc, i) => acc + i.sizeBytes, 0) / (1024 * 1024)).toFixed(2)} MB
              </span>
            </div>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
              {images.map((img, index) => (
                <div
                  key={img.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 bg-white hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setLightboxImage(img)}
                      className="relative w-12 h-12 rounded border border-slate-200 overflow-hidden bg-slate-100 shrink-0 group cursor-pointer"
                      title="Inspect screenshot"
                    >
                      <img
                        src={img.previewUrl}
                        alt={img.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                        <ZoomIn className="w-4 h-4" />
                      </span>
                    </button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-medium text-slate-900">
                        <span className="font-mono-tabular text-slate-500">
                          Page {index + 1}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="truncate">{img.name}</span>
                      </div>
                      <p className="text-xs text-slate-500 font-mono-tabular mt-0.5">
                        {Math.round(img.sizeBytes / 1024)} KB
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setLightboxImage(img)}
                      className="p-2 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100 transition-colors cursor-pointer"
                      title="Zoom screenshot"
                      aria-label={`Zoom ${img.name}`}
                    >
                      <FileImage className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={index === 0 || isAnalyzing}
                      onClick={() => onMoveImage(img.id, 'up')}
                      className="p-2 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100 disabled:opacity-30 transition-colors cursor-pointer"
                      title="Move page earlier"
                      aria-label="Move page up"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={index === images.length - 1 || isAnalyzing}
                      onClick={() => onMoveImage(img.id, 'down')}
                      className="p-2 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100 disabled:opacity-30 transition-colors cursor-pointer"
                      title="Move page later"
                      aria-label="Move page down"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={() => onRemoveImage(img.id)}
                      className="p-2 text-slate-500 hover:text-red-600 rounded hover:bg-red-50 disabled:opacity-30 transition-colors cursor-pointer"
                      title="Remove screenshot"
                      aria-label={`Remove ${img.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            disabled={images.length === 0 || isAnalyzing}
            onClick={onAnalyze}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Extracting & Verifying ({images.length} {images.length === 1 ? 'page' : 'pages'})...
              </>
            ) : (
              <>
                <ScanSearch className="w-4 h-4" />
                Extract & Verify Report
              </>
            )}
          </button>
        </div>
      </div>

      {/* Lightbox Screenshot Zoom */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-w-5xl w-full max-h-[90vh] bg-white rounded-lg border border-slate-200 overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-4 bg-white">
              <div className="text-sm font-medium text-slate-900 truncate">
                {lightboxImage.name}
              </div>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100 cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-auto bg-slate-100 p-4 flex items-center justify-center">
              <img
                src={lightboxImage.previewUrl}
                alt={lightboxImage.name}
                className="max-w-full h-auto rounded border border-slate-200"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
