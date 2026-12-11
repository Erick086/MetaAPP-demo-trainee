export const IMAGE_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Devolve a mensagem de erro, ou null se a imagem for válida. */
export function validateImage(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) {
    return "Formato não aceito. Use JPG, PNG ou WebP.";
  }
  if (file.size > IMAGE_MAX_BYTES) {
    return "A imagem deve ter no máximo 5 MB.";
  }
  return null;
}
