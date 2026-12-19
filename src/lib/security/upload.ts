export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const ALLOWED_AUDIO_MIME_TYPES = [
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/mp4",
  "audio/x-m4a",
  "audio/ogg",
] as const;

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_AUDIO_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB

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

export function validateProductAudioUpload(file: {
  name: string;
  type: string;
  size: number;
}): { valid: true } | { valid: false; error: string } {
  if (
    file.type &&
    !(ALLOWED_AUDIO_MIME_TYPES as readonly string[]).includes(
      file.type.toLowerCase()
    )
  ) {
    return {
      valid: false,
      error: "Only MP3, WAV, M4A, or OGG audio clips are permitted.",
    };
  }

  if (file.size <= 0 || file.size > MAX_AUDIO_UPLOAD_BYTES) {
    return {
      valid: false,
      error: "Audio file size must be between 1 byte and 8 MB.",
    };
  }

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!["mp3", "wav", "m4a", "ogg"].includes(ext)) {
    return {
      valid: false,
      error: "Invalid audio file extension.",
    };
  }

  return { valid: true };
}

export function sanitizeStorageFilename(filename: string): string {
  const base = filename
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^\.+/, "");
  return base.slice(0, 80) || "file";
}
