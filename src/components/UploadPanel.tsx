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
    <section className="bg-white border border-black/[0.07] rounded-xl">
      <div className="px-4 py-3 border-b border-black/[0.06] flex items-center justify-between gap-4">
        <div>
          <h2 className="text-[12px] font-semibold text-[#1D1D1F]">
            Screenshots
          </h2>
          <p className="text-[11px] text-[#6E6E73] mt-0.5">
            1 to 10 PNG or JPG pages
          </p>
        </div>
        {images.length > 0 && (
          <button
            type="button"
            onClick={onClearImages}
            disabled={isAnalyzing}
            className="text-[11px] font-medium text-[#6E6E73] hover:text-red-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            Clear
          </button>
        )}
      </div>

      <div className="p-4 space-y-3">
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
            compact ? 'px-3 py-4' : 'px-5 py-6'
          } ${
            isDragging
              ? 'border-[#1D1D1F] bg-[#F5F5F7]'
              : 'border-black/[0.14] hover:border-black/30 hover:bg-[#F5F5F7]/60'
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
          <div className="mx-auto w-8 h-8 rounded-lg bg-[#F5F5F7] border border-black/[0.06] flex items-center justify-center text-[#1D1D1F] mb-2">
            <Upload className="w-4 h-4" />
          </div>
          <p className="text-[12px] font-medium text-[#1D1D1F]">
            Drop PNG or JPG files here, or browse
          </p>
          <p className="text-[11px] text-[#6E6E73] mt-0.5">
            Auto-detects Format A, ThinhNam / ឆ្នោតខ្មែរ, and ឆ្នោតVN
          </p>
        </div>

        {/* Uploaded queue */}
        {images.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-[#6E6E73]">
              <span>
                {images.length} {images.length === 1 ? 'page' : 'pages'} queued
              </span>
              <span className="font-mono-tabular">
                {(images.reduce((acc, i) => acc + i.sizeBytes, 0) / (1024 * 1024)).toFixed(2)} MB
              </span>
            </div>
            <div className="divide-y divide-black/[0.05] border border-black/[0.07] rounded-lg overflow-hidden">
              {images.map((img, index) => (
                <div
                  key={img.id}
                  className="flex items-center justify-between gap-2.5 px-2.5 py-2 bg-white hover:bg-[#F5F5F7]/60 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => setLightboxImage(img)}
                      className="relative w-9 h-9 rounded border border-black/[0.08] overflow-hidden bg-[#F5F5F7] shrink-0 group cursor-pointer"
                      title="Inspect screenshot"
                    >
                      <img
                        src={img.previewUrl}
                        alt={img.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                        <ZoomIn className="w-3.5 h-3.5" />
                      </span>
                    </button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#1D1D1F]">
                        <span className="font-mono-tabular text-[#6E6E73]">
                          P{index + 1}
                        </span>
                        <span aria-hidden="true" className="text-black/20">·</span>
                        <span className="truncate">{img.name}</span>
                      </div>
                      <p className="text-[10px] text-[#86868B] font-mono-tabular">
                        {Math.round(img.sizeBytes / 1024)} KB
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setLightboxImage(img)}
                      className="p-1.5 text-[#6E6E73] hover:text-[#1D1D1F] rounded hover:bg-[#F5F5F7] transition-colors cursor-pointer"
                      title="Zoom screenshot"
                      aria-label={`Zoom ${img.name}`}
                    >
                      <FileImage className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === 0 || isAnalyzing}
                      onClick={() => onMoveImage(img.id, 'up')}
                      className="p-1.5 text-[#6E6E73] hover:text-[#1D1D1F] rounded hover:bg-[#F5F5F7] disabled:opacity-30 transition-colors cursor-pointer"
                      title="Move page earlier"
                      aria-label="Move page up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === images.length - 1 || isAnalyzing}
                      onClick={() => onMoveImage(img.id, 'down')}
                      className="p-1.5 text-[#6E6E73] hover:text-[#1D1D1F] rounded hover:bg-[#F5F5F7] disabled:opacity-30 transition-colors cursor-pointer"
                      title="Move page later"
                      aria-label="Move page down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={() => onRemoveImage(img.id)}
                      className="p-1.5 text-[#6E6E73] hover:text-red-600 rounded hover:bg-red-50 disabled:opacity-30 transition-colors cursor-pointer"
                      title="Remove screenshot"
                      aria-label={`Remove ${img.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-lg bg-red-50/80 border border-red-200/70 text-[11px] text-red-800 leading-relaxed">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end pt-0.5">
          <button
            type="button"
            disabled={images.length === 0 || isAnalyzing}
            onClick={onAnalyze}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-[12px] font-medium text-white bg-[#1D1D1F] rounded-lg hover:bg-[#333336] disabled:bg-black/15 disabled:text-black/40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Extracting ({images.length} {images.length === 1 ? 'page' : 'pages'})...
              </>
            ) : (
              <>
                <ScanSearch className="w-3.5 h-3.5" />
                Verify Report
              </>
            )}
          </button>
        </div>
      </div>

      {/* Lightbox Screenshot Zoom */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-w-5xl w-full max-h-[90vh] bg-white rounded-xl border border-black/[0.08] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-2.5 border-b border-black/[0.06] flex items-center justify-between gap-4 bg-white">
              <div className="text-[12px] font-medium text-[#1D1D1F] truncate">
                {lightboxImage.name}
              </div>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="p-1 text-[#6E6E73] hover:text-[#1D1D1F] rounded hover:bg-[#F5F5F7] cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-auto bg-[#F5F5F7] p-4 flex items-center justify-center">
              <img
                src={lightboxImage.previewUrl}
                alt={lightboxImage.name}
                className="max-w-full h-auto rounded border border-black/[0.08]"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
