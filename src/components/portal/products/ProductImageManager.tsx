import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import type { ProductImage } from '../../../types/portal';
import {
  createProductImageId,
  isSafeProductImageUrl,
  normalizeProductImages,
} from '../../../utils/productStorage';

interface ProductImageManagerProps {
  images: ProductImage[];
  onChange: (nextImages: ProductImage[]) => void;
}

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
]);

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export function ProductImageManager({
  images,
  onChange,
}: ProductImageManagerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{
    completed: number;
    total: number;
  } | null>(null);

  const handleFilesSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (fileList.length === 0) return;

    setError(null);
    const validFiles: File[] = [];
    const rejectedNames: string[] = [];

    for (const file of fileList) {
      const mime = file.type.toLowerCase().trim();
      if (mime && !ALLOWED_MIME_TYPES.has(mime)) {
        rejectedNames.push(`${file.name} (unsupported type)`);
        continue;
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        rejectedNames.push(`${file.name} (> 5 MB)`);
        continue;
      }
      validFiles.push(file);
    }

    if (rejectedNames.length > 0) {
      setError(
        `Skipped ${rejectedNames.join(', ')}. Allowed: PNG, JPG, WebP, GIF up to 5 MB each.`
      );
    }

    if (validFiles.length === 0) return;

    setUploadProgress({ completed: 0, total: validFiles.length });
    const added: ProductImage[] = [];

    for (let i = 0; i < validFiles.length; i += 1) {
      const file = validFiles[i];
      try {
        const dataUrl = await readFileAsDataUrl(file);
        added.push({
          id: createProductImageId(),
          url: dataUrl,
          fileName: file.name,
          file,
          isPrimary: images.length === 0 && added.length === 0,
          order: images.length + added.length,
          sizeBytes: file.size,
        });
      } catch {
        setError(`Could not process "${file.name}".`);
      }
      setUploadProgress({ completed: i + 1, total: validFiles.length });
    }

    if (added.length > 0) {
      onChange(normalizeProductImages([...images, ...added]));
    }
    window.setTimeout(() => setUploadProgress(null), 500);
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!isSafeProductImageUrl(trimmed)) {
      setError('Image URL must start with https://, http://, or /.');
      return;
    }
    setError(null);
    const nextItem: ProductImage = {
      id: createProductImageId(),
      url: trimmed,
      fileName: 'Linked image',
      isPrimary: images.length === 0,
      order: images.length,
    };
    onChange(normalizeProductImages([...images, nextItem]));
    setUrlInput('');
  };

  const handleSetPrimary = (imageId: string) => {
    onChange(
      normalizeProductImages(
        images.map((img) => ({
          ...img,
          isPrimary: img.id === imageId,
        }))
      )
    );
  };

  const handleRemove = (imageId: string) => {
    onChange(normalizeProductImages(images.filter((img) => img.id !== imageId)));
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= images.length) return;
    const copy = [...images];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);
    onChange(normalizeProductImages(copy));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-white">Product Images</p>
          <p className="text-xs text-[#94A3B8]">
            Upload multiple angles, set a primary cover, or reorder thumbnails.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFilesSelected}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-4 text-xs font-semibold text-white shadow-sm hover:brightness-110 whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Upload Images</span>
          </button>
        </div>
      </div>

      {/* Add via URL */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <ImagePlus
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
            aria-hidden="true"
          />
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            placeholder="Or paste product image URL (https://...)"
            aria-label="Product image URL"
            className="h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] pl-9 pr-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={handleAddUrl}
          className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 text-xs font-semibold text-white hover:border-[#00C6E8]/50 whitespace-nowrap"
        >
          Add URL
        </button>
      </div>

      {/* Upload Feedback Bar */}
      {uploadProgress && (
        <div className="rounded-xl border border-[#00C6E8]/35 bg-[#0D1729] px-3.5 py-2.5">
          <div className="flex items-center justify-between text-xs text-[#00C6E8]">
            <span>Processing images locally...</span>
            <span className="tabular-nums font-semibold">
              {uploadProgress.completed} / {uploadProgress.total}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#050B18]">
            <div
              style={{
                width: `${Math.round(
                  (uploadProgress.completed / Math.max(1, uploadProgress.total)) *
                    100
                )}%`,
              }}
              className="h-full bg-gradient-to-r from-[#1261FF] to-[#00C6E8] transition-all"
            />
          </div>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-950/35 px-3.5 py-2.5 text-xs font-medium text-rose-200"
        >
          {error}
        </p>
      )}

      {/* Images Grid or Empty State */}
      {images.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#1E2D47] bg-[#0D1729] px-5 py-8 text-center">
          <ImagePlus
            className="mx-auto h-7 w-7 text-[#00C6E8]"
            aria-hidden="true"
          />
          <p className="mt-2.5 text-xs sm:text-sm font-medium text-[#CBD5E1]">
            Upload product images to showcase your products.
          </p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3.5 text-xs font-semibold text-[#00C6E8] hover:border-[#00C6E8]/50"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Choose Images</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((img, index) => (
            <div
              key={img.id}
              className={`overflow-hidden rounded-2xl border bg-[#0D1729] transition-colors ${
                img.isPrimary ? 'border-[#00C6E8]' : 'border-[#1E2D47]'
              }`}
            >
              <div className="relative aspect-square w-full bg-[#050B18]">
                <img
                  src={img.url}
                  alt={img.fileName || `Product image ${index + 1}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="space-y-2 p-2.5">
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span
                    className={`font-semibold truncate ${
                      img.isPrimary ? 'text-[#00C6E8]' : 'text-[#94A3B8]'
                    }`}
                  >
                    {img.isPrimary ? 'Primary Image' : `Image ${index + 1}`}
                  </span>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMove(index, -1)}
                      aria-label={`Move image ${index + 1} left`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#101C32] hover:text-white disabled:opacity-30"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={index === images.length - 1}
                      onClick={() => handleMove(index, 1)}
                      aria-label={`Move image ${index + 1} right`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#101C32] hover:text-white disabled:opacity-30"
                    >
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-1.5">
                  {!img.isPrimary ? (
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(img.id)}
                      className="inline-flex flex-1 min-h-[30px] items-center justify-center gap-1 rounded-lg border border-[#1E2D47] bg-[#101C32] px-2 text-[11px] font-semibold text-[#CBD5E1] hover:border-[#00C6E8]/50 hover:text-[#00C6E8]"
                    >
                      <Star className="h-3 w-3" aria-hidden="true" />
                      <span>Set Primary</span>
                    </button>
                  ) : (
                    <span className="inline-flex flex-1 min-h-[30px] items-center justify-center gap-1 text-[11px] font-semibold text-[#00C6E8]">
                      <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                      <span>Primary</span>
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => handleRemove(img.id)}
                    aria-label={`Remove image ${index + 1}`}
                    className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg border border-[#1E2D47] bg-[#050B18] text-rose-300 hover:border-rose-500/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
