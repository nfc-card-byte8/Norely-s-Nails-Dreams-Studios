export type VideoEmbed = { kind: "iframe" | "file" | "link"; url: string };

/** Cómo mostrar un vídeo alojado fuera: reproductor incrustado, archivo directo o enlace. */
export function externalVideo(address: string): VideoEmbed {
  const url = new URL(address);
  const host = url.hostname.replace(/^(www|m)\./, "");
  const path = url.pathname.split("/").filter(Boolean);

  if (host === "youtu.be" || host === "youtube.com" || host === "youtube-nocookie.com") {
    const id =
      host === "youtu.be" ? path[0] : ["embed", "shorts", "live"].includes(path[0]) ? path[1] : url.searchParams.get("v");
    if (id && /^[\w-]+$/.test(id)) return { kind: "iframe", url: `https://www.youtube-nocookie.com/embed/${id}?rel=0` };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const at = path.findIndex((p) => /^\d+$/.test(p));
    if (at >= 0) {
      // Los vídeos ocultos llevan un código: vimeo.com/123/abc o ?h=abc.
      const hash = url.searchParams.get("h") ?? path[at + 1];
      const query = hash && /^[0-9a-f]+$/i.test(hash) ? `?h=${hash}` : "";
      return { kind: "iframe", url: `https://player.vimeo.com/video/${path[at]}${query}` };
    }
  }
  if (/\.(mp4|webm|mov)$/i.test(url.pathname)) return { kind: "file", url: address };
  return { kind: "link", url: address };
}
