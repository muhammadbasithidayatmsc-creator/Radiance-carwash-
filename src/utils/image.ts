/**
 * Client-Side Image Compression Utility
 * Resizes and compresses images to lightweight Base64 strings for IndexedDB storage
 */

export async function compressImage(
  fileOrBase64: File | string,
  maxWidth = 800,
  maxHeight = 800,
  quality = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    const processImageSrc = (src: string) => {
      const img = new Image();
      img.src = src;

      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;

        // Calculate aspect ratio
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas 2D Context tidak tersedia'));
          return;
        }

        // Draw and compress
        ctx.drawImage(img, 0, 0, width, height);
        const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedBase64);
      };

      img.onerror = (err) => reject(err);
    };

    if (typeof fileOrBase64 === 'string') {
      if (fileOrBase64.startsWith('data:image') || fileOrBase64.startsWith('http') || fileOrBase64.startsWith('blob:')) {
        processImageSrc(fileOrBase64);
      } else {
        resolve(fileOrBase64);
      }
    } else {
      const reader = new FileReader();
      reader.readAsDataURL(fileOrBase64);
      reader.onload = (event) => {
        processImageSrc(event.target?.result as string);
      };
      reader.onerror = (err) => reject(err);
    }
  });
}
