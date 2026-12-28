/** Qué archivos se pueden subir desde el panel y a dónde van. */
const IMAGES = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif" };

export const UPLOADS = {
  video: { bucket: "lesson-videos", folder: "", maxMb: 50, types: { mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime" } },
  guide: { bucket: "lesson-guides", folder: "", maxMb: 50, types: { pdf: "application/pdf" } },
  cover: { bucket: "public-media", folder: "courses/", maxMb: 5, types: IMAGES },
  photo: { bucket: "public-media", folder: "products/", maxMb: 5, types: IMAGES },
} as const satisfies Record<string, { bucket: string; folder: string; maxMb: number; types: Record<string, string> }>;

export type UploadTarget = keyof typeof UPLOADS;

export function isUploadTarget(value: unknown): value is UploadTarget {
  return typeof value === "string" && Object.hasOwn(UPLOADS, value);
}

export function accept(target: UploadTarget) {
  return Object.keys(UPLOADS[target].types).map((ext) => `.${ext}`).join(",");
}

/** Extensión y tipo de un archivo admitido, o el motivo por el que no se admite. */
export function checkFile(target: UploadTarget, name: string, bytes: number) {
  const { types, maxMb } = UPLOADS[target];
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  const type = (types as Record<string, string>)[ext];
  if (!type) return { error: `Ese tipo de archivo no se admite. Usa ${Object.keys(types).join(", ").toUpperCase()}.` };
  if (bytes > maxMb * 1024 * 1024) {
    const advice = target === "video" ? " Comprímelo, o súbelo a YouTube o Vimeo como no listado y añade el enlace." : "";
    return { error: `El archivo pesa ${Math.ceil(bytes / 1024 / 1024)} MB y el máximo son ${maxMb} MB.${advice}` };
  }
  if (bytes === 0) return { error: "El archivo está vacío." };
  return { ext, type };
}

/** ¿Es una ruta de las que genera el panel para este elemento? */
export function ownsPath(target: UploadTarget, parentId: string, path: string) {
  const prefix = `${UPLOADS[target].folder}${parentId}/`;
  return path.startsWith(prefix) && /^[0-9a-f-]{36}\.[a-z0-9]{3,4}$/.test(path.slice(prefix.length));
}
