import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Loader2,
  ScanSearch,
  Trash2,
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
    const validFiles = Array.from(fileList).filter(
      (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|heic|heif)$/i.test(f.name)
    );
    if (validFiles.length === 0) return;
    const items = await Promise.all(
      validFiles.slice(0, 10 - images.length).map(fileToBase64Item)
    );
    onAddImages(items);
  };

  return (
    <section className="bg-white border border-black/[0.07] rounded-2xl overflow-hidden">
      <div className="px-4 py-3 border-b border-black/[0.06] flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[13px] font-semibold text-[#1D1D1F]">
            Report Screenshots
          </h2>
          <p className="text-[11px] text-[#6E6E73] mt-0.5">
            1 to 10 pages · auto-detects report format
          </p>
        </div>
        {images.length > 0 && (
          <button
            type="button"
            onClick={onClearImages}
            disabled={isAnalyzing}
            className="min-h-[44px] px-3 text-[12px] font-medium text-[#6E6E73] hover:text-red-600 rounded-xl hover:bg-[#F5F5F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            Clear All
          </button>
        )}
      </div>

      <div className="p-4 space-y-3">
        {/* Large Thumb-Friendly Tap Zone */}
        <button
          type="button"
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
          className={`w-full border border-dashed rounded-xl transition-colors cursor-pointer text-center flex flex-col items-center justify-center ${
            compact ? 'min-h-[96px] px-4 py-4' : 'min-h-[140px] px-5 py-6'
          } ${
            isDragging
              ? 'border-[#1D1D1F] bg-[#F5F5F7]'
              : 'border-black/[0.16] bg-[#F5F5F7]/40 hover:border-black/30 hover:bg-[#F5F5F7]/80 active:bg-[#E8E8ED]/70'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              void handleFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <div className="w-11 h-11 rounded-xl bg-white border border-black/[0.07] flex items-center justify-center text-[#1D1D1F] mb-2.5 shadow-2xs">
            <Camera className="w-5 h-5" />
          </div>
          <span className="text-[13px] font-semibold text-[#1D1D1F]">
            Select / Take Report Photos
          </span>
          <span className="text-[11px] text-[#6E6E73] mt-1">
            Format A, ThinhNam, ឆ្នោតខ្មែរ, or ឆ្នោតVN
          </span>
        </button>

        {/* Horizontal Thumbnail Strip */}
        {images.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-[#6E6E73]">
              <span>
                {images.length} {images.length === 1 ? 'page' : 'pages'} ready
              </span>
              <span className="font-mono-tabular">
                {(images.reduce((acc, i) => acc + i.sizeBytes, 0) / (1024 * 1024)).toFixed(2)} MB
              </span>
            </div>

            <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1 snap-x no-scrollbar">
              {images.map((img, index) => (
                <div
                  key={img.id}
                  className="snap-start shrink-0 w-[144px] border border-black/[0.08] rounded-xl bg-[#F5F5F7]/50 p-2 flex flex-col gap-2"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxImage(img)}
                    className="relative w-full h-24 rounded-lg border border-black/[0.07] overflow-hidden bg-white group cursor-pointer"
                    title="Inspect screenshot"
                    aria-label={`Zoom ${img.name}`}
                  >
                    <img
                      src={img.previewUrl}
                      alt={img.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-mono-tabular font-semibold">
                      P{index + 1}
                    </span>
                    <span className="absolute bottom-1.5 right-1.5 w-7 h-7 rounded-md bg-black/60 text-white flex items-center justify-center">
                      <ZoomIn className="w-3.5 h-3.5" />
                    </span>
                  </button>

                  <div className="text-[10px] text-[#6E6E73] truncate px-0.5">
                    {img.name}
                  </div>

                  {/* Touch-Friendly Reorder & Remove Bar (44px height, 8px gaps) */}
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={index === 0 || isAnalyzing}
                      onClick={() => onMoveImage(img.id, 'up')}
                      className="min-h-[44px] flex items-center justify-center rounded-lg bg-white border border-black/[0.08] text-[#1D1D1F] hover:bg-[#F5F5F7] disabled:opacity-30 transition-colors cursor-pointer"
                      title="Move earlier"
                      aria-label={`Move ${img.name} left`}
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={index === images.length - 1 || isAnalyzing}
                      onClick={() => onMoveImage(img.id, 'down')}
                      className="min-h-[44px] flex items-center justify-center rounded-lg bg-white border border-black/[0.08] text-[#1D1D1F] hover:bg-[#F5F5F7] disabled:opacity-30 transition-colors cursor-pointer"
                      title="Move later"
                      aria-label={`Move ${img.name} right`}
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={() => onRemoveImage(img.id)}
                      className="min-h-[44px] flex items-center justify-center rounded-lg bg-white border border-black/[0.08] text-red-600 hover:bg-red-50 disabled:opacity-30 transition-colors cursor-pointer"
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
          <div className="p-3 rounded-xl bg-red-50/90 border border-red-200/80 text-[12px] text-red-800 leading-relaxed">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end">
          <button
            type="button"
            disabled={images.length === 0 || isAnalyzing}
            onClick={onAnalyze}
            className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-[13px] font-semibold text-white bg-[#1D1D1F] rounded-xl hover:bg-[#333336] disabled:bg-black/15 disabled:text-black/40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Extracting ({images.length} {images.length === 1 ? 'page' : 'pages'})...
              </>
            ) : (
              <>
                <ScanSearch className="w-4 h-4" />
                Verify Report
              </>
            )}
          </button>
        </div>
      </div>

      {/* Lightbox Screenshot Zoom */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-8 pt-safe pb-safe"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-w-5xl w-full max-h-[88vh] bg-white rounded-2xl border border-black/[0.08] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-2 border-b border-black/[0.06] flex items-center justify-between gap-3 bg-white">
              <div className="text-[12px] font-medium text-[#1D1D1F] truncate">
                {lightboxImage.name}
              </div>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#6E6E73] hover:text-[#1D1D1F] rounded-xl hover:bg-[#F5F5F7] cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-auto bg-[#F5F5F7] p-3 flex items-center justify-center">
              <img
                src={lightboxImage.previewUrl}
                alt={lightboxImage.name}
                className="max-w-full h-auto rounded-lg border border-black/[0.08]"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
