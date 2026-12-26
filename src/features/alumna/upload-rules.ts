export const MAX_FILES = 5;
export const MAX_NOTE = 2000;
/** Límite por archivo del plan gratuito de Supabase. */
export const MAX_MB = 50;

/**
 * Tipos que administración puede abrir en el navegador, con la extensión que se guarda.
 * HEIC queda fuera a propósito: el iPhone lo convierte a JPG al elegir la foto si no se pide.
 */
export const FILE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "application/pdf": "pdf",
};

export function fileProblem(file: { name: string; type: string; size: number }): string | null {
  if (!FILE_TYPES[file.type]) return `«${file.name}» no es una foto JPG, PNG o WebP, un vídeo MP4 o MOV, ni un PDF.`;
  if (file.size > MAX_MB * 1024 * 1024) return `«${file.name}» pasa de ${MAX_MB} MB. Recorta el vídeo o baja su calidad.`;
  if (file.size === 0) return `«${file.name}» está vacío.`;
  return null;
}
