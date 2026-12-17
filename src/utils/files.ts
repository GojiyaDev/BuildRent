const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** Reads an image file and returns a resized JPEG data URL for local storage. */
export async function compressImageFile(file: File, maxWidth = 1100, quality = 0.8): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG or WebP).');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image is larger than 5 MB. Please choose a smaller file.');
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the image file.'));
    reader.readAsDataURL(file);
  });
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('The selected file is not a valid image.'));
    img.src = dataUrl;
  });
  const scale = Math.min(1, maxWidth / image.width);
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not process this image.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);
  const output = canvas.toDataURL('image/jpeg', quality);
  if (output.length > 1_800_000) {
    throw new Error('The processed image is still too large. Use a smaller image.');
  }
  return output;
}
