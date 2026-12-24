/** Longest side of a stored photo, in pixels. Plenty for any screen, and saves storage. */
const MAX_SIDE = 2560

/**
 * Redraws a photo before upload, which leaves out everything that isn't the picture: GPS location,
 * camera details, comments. Phone photos carry these, and other people may see the picture.
 * GIFs are returned as they are, because redrawing would stop the animation.
 *
 * The result can have a different type from the original (some browsers can't write WebP), so use
 * the returned file's `type`.
 */
export async function cleanImage(file: File): Promise<File> {
  if (file.type === 'image/gif') return file

  let bitmap: ImageBitmap
  try {
    // "from-image" applies the photo's rotation, which is stored in the details we drop.
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error("This image can't be read. Please try another file.")
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, file.type, 0.9))
  // Never fall back to the original: it could still hold a location.
  if (!blob) throw new Error("This image can't be prepared for upload. Please try another file.")
  return new File([blob], 'image', { type: blob.type })
}
