import "server-only";
import type { adminClient } from "./server";

/** Enlaces de una hora a archivos privados, por ruta. Los que faltan en el depósito no salen. */
export async function signedUrls(
  db: Awaited<ReturnType<typeof adminClient>>["db"],
  bucket: "lesson-videos" | "lesson-guides" | "practice-files" | "certificates",
  paths: (string | null)[],
) {
  const wanted = paths.filter((p) => p !== null);
  const urls = new Map<string, string>();
  if (wanted.length === 0) return urls;
  const { data, error } = await db.storage.from(bucket).createSignedUrls(wanted, 3600);
  if (error) throw error;
  for (const { path, signedUrl } of data) if (path && signedUrl) urls.set(path, signedUrl);
  return urls;
}
