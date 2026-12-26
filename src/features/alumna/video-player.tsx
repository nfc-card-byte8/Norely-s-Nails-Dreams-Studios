"use client";

import { useEffect, useRef, useState } from "react";
import { Notice } from "@/components/ui";
import { renewVideo } from "./actions";
import type { LessonVideo } from "./data";

export function VideoPlayer({ video }: { video: LessonVideo }) {
  // Se queda con el primer enlace: marcar la clase genera otro, y cambiarlo cortaría el vídeo.
  const [url, setUrl] = useState(video.embed?.url);
  const [failed, setFailed] = useState(false);
  const renewed = useRef(false);
  const resume = useRef({ time: 0, playing: false });
  const player = useRef<HTMLVideoElement>(null);

  // El enlace caduca. Al primer fallo pide otro y sigue donde estaba; al segundo, avisa.
  async function recover() {
    const element = player.current;
    if (!element) return;
    if (renewed.current) return setFailed(true);
    renewed.current = true;
    resume.current = { time: element.currentTime, playing: !element.paused };
    const next = await renewVideo(video.id).catch(() => null);
    if (!next) setFailed(true);
    else if (next === url) element.load();
    else setUrl(next);
  }

  // Un fallo anterior a la hidratación no llega a onError.
  const recoverEarly = useRef(recover);
  useEffect(() => {
    if (player.current?.error) void recoverEarly.current();
  }, []);

  if (!video.embed || !url || failed) {
    return <Notice tone="error">Este vídeo no se puede reproducir ahora. Recarga la página y, si sigue igual, avisa a la academia.</Notice>;
  }
  if (video.embed.kind === "link") {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold text-oro-hondo underline underline-offset-4">
        Ver el vídeo en otra pestaña
      </a>
    );
  }
  if (video.embed.kind === "iframe") {
    return (
      <iframe
        src={url}
        title={video.title}
        allow="fullscreen; picture-in-picture; encrypted-media"
        allowFullScreen
        className="aspect-video w-full rounded-md bg-negro"
      />
    );
  }

  return (
    <video
      ref={player}
      src={url}
      aria-label={video.title}
      controls
      controlsList="nodownload"
      playsInline
      preload="metadata"
      onError={() => void recover()}
      onLoadedMetadata={(event) => {
        const { time, playing } = resume.current;
        if (time > 0) event.currentTarget.currentTime = time;
        if (playing) void event.currentTarget.play().catch(() => {});
        resume.current = { time: 0, playing: false };
      }}
      onPlaying={() => {
        renewed.current = false;
      }}
      className="aspect-video w-full rounded-md bg-negro"
    />
  );
}
