export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateProductImageUpload(file: {
  name: string;
  type: string;
  size: number;
}): { valid: true } | { valid: false; error: string } {
  if (
    !(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(
      file.type.toLowerCase()
    )
  ) {
    return {
      valid: false,
      error: "Only JPEG, PNG, and WebP images are permitted.",
    };
  }

  if (file.size <= 0 || file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return {
      valid: false,
      error: "Image size must be between 1 byte and 5 MB.",
    };
  }

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!["jpg", "jpeg", "png", "webp"].includes(ext)) {
    return {
      valid: false,
      error: "Invalid image file extension.",
    };
  }

  return { valid: true };
}
