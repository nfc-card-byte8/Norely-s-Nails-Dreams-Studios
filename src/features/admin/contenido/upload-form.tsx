"use client";

import { useId, useState } from "react";
import { Nail } from "@/components/nail";
import { Button, Notice } from "@/components/ui";
import { attachUpload, prepareUpload } from "./actions";
import { accept, checkFile, UPLOADS, type UploadTarget } from "./uploads";

function send(url: string, type: string, file: File, onProgress: (percent: number) => void) {
  // XMLHttpRequest y no fetch: es el único que informa del avance de la subida.
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", url);
    request.setRequestHeader("content-type", type);
    request.setRequestHeader("cache-control", "max-age=3600");
    request.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    request.onload = () => (request.status < 300 ? resolve() : reject(new Error(`${request.status} ${request.responseText}`)));
    request.onerror = () => reject(new Error("Sin conexión"));
    request.send(file);
  });
}

type Props = { target: UploadTarget; parentId: string; label: string; submit: string; withTitle?: boolean };

export function UploadForm({ target, parentId, label, submit, withTitle = false }: Props) {
  const id = useId();
  const [title, setTitle] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<{ error?: string; done?: string }>({});

  async function onSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = (form.elements.namedItem("file") as HTMLInputElement).files?.[0];
    if (!file) return setResult({ error: "Elige un archivo." });
    const check = checkFile(target, file.name, file.size);
    if (check.error !== undefined) return setResult({ error: check.error });

    setResult({});
    setProgress(0);
    try {
      const ticket = await prepareUpload(target, parentId, file.name, file.size);
      if (ticket.error !== undefined) return setResult({ error: ticket.error });
      await send(ticket.url, ticket.type, file, setProgress);
      const saved = await attachUpload(target, parentId, ticket.path, title);
      setResult(saved);
      if (saved.done) {
        form.reset();
        setTitle("");
      }
    } catch (error) {
      console.error(error);
      setResult({ error: "La subida se ha cortado. Comprueba tu conexión y prueba otra vez." });
    } finally {
      setProgress(null);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <label htmlFor={`${id}-file`} className="mb-1.5 block font-semibold">{label}</label>
        <input
          id={`${id}-file`}
          name="file"
          type="file"
          accept={accept(target)}
          aria-describedby={`${id}-nota`}
          onChange={(e) => {
            const name = e.target.files?.[0]?.name;
            if (withTitle && name && !title) setTitle(name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
          }}
          className="block w-full text-tinta-suave file:mr-4 file:min-h-11 file:rounded-full file:border file:border-solid file:border-oro file:bg-transparent file:px-5 file:font-semibold file:text-negro"
        />
        <p id={`${id}-nota`} className="mt-1.5 text-sm text-tinta-suave">
          {Object.keys(UPLOADS[target].types).join(", ").toUpperCase()}. Hasta {UPLOADS[target].maxMb} MB.
        </p>
      </div>
      {withTitle && (
        <div>
          <label htmlFor={`${id}-title`} className="mb-1.5 block font-semibold">Título</label>
          <input
            id={`${id}-title`}
            value={title}
            maxLength={160}
            onChange={(e) => setTitle(e.target.value)}
            className="min-h-11 w-full rounded-md border border-campo bg-hueso-claro px-3 py-2"
          />
        </div>
      )}
      {result.error && <Notice tone="error">{result.error}</Notice>}
      {result.done && <Notice>{result.done}</Notice>}
      <div className="flex items-center gap-4">
        <Button type="submit" variant="linea" disabled={progress !== null}>{progress === null ? submit : "Subiendo…"}</Button>
        {progress !== null && (
          <>
            <Nail value={progress} className="h-12" />
            <progress value={progress} max={100} aria-label="Avance de la subida" className="sr-only" />
            <span>{progress} %</span>
          </>
        )}
      </div>
    </form>
  );
}
