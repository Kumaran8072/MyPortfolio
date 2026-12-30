const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 8000;
const DEFAULT_MAX_WIDTH = 960;
const DEFAULT_QUALITY = 0.78;

export interface CompressImageOptions {
  maxWidth?: number;
  quality?: number;
}

async function loadImageElement(file: File): Promise<HTMLImageElement> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Invalid image file'));
      element.src = objectUrl;
    });
    return img;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function compressImage(
  file: File,
  options?: CompressImageOptions,
): Promise<string> {
  if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    throw new Error('Only PNG, JPEG, or WebP images are allowed');
  }

  if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('Image must be between 1 byte and 10MB');
  }

  const image = await loadImageElement(file);
  if (
    image.naturalWidth === 0 ||
    image.naturalHeight === 0 ||
    image.naturalWidth > MAX_IMAGE_DIMENSION ||
    image.naturalHeight > MAX_IMAGE_DIMENSION
  ) {
    throw new Error('Invalid image dimensions');
  }

  const maxWidth = options?.maxWidth ?? DEFAULT_MAX_WIDTH;
  const quality = options?.quality ?? DEFAULT_QUALITY;

  const scale = image.naturalWidth > maxWidth ? maxWidth / image.naturalWidth : 1;
  const targetWidth = Math.max(1, Math.round(image.naturalWidth * scale));
  const targetHeight = Math.max(1, Math.round(image.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas unavailable');
  }

  ctx.drawImage(image, 0, 0, targetWidth, targetHeight);

  const dataUrl = canvas.toDataURL('image/webp', quality);
  if (!dataUrl.startsWith('data:image/webp')) {
    return canvas.toDataURL('image/jpeg', quality);
  }

  return dataUrl;
}
