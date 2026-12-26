"use client";

import { useRef, useState } from "react";
import { Button, Notice } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { submitPractice } from "./actions";
import { FILE_TYPES, fileProblem, MAX_FILES, MAX_MB, MAX_NOTE } from "./upload-rules";

export function PracticeForm({ practiceId, userId }: { practiceId: string; userId: string }) {
  const [files, setFiles] = useState<File[]>([]);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<string>();
  const [error, setError] = useState<string>();
  // Lo ya subido no se repite si falla la conexión a mitad.
  const uploaded = useRef(new Map<File, string>());

  function add(list: FileList) {
    const chosen = [...list];
    const problem = chosen.map(fileProblem).find(Boolean);
    const next = [...files, ...chosen.filter((f) => !fileProblem(f))];
    setError(problem ?? (next.length > MAX_FILES ? `Puedes adjuntar hasta ${MAX_FILES} archivos.` : undefined));
    setFiles(next.slice(0, MAX_FILES));
  }

  async function send() {
    setError(undefined);
    if (files.length === 0) return setError("Adjunta al menos una foto, un vídeo o un PDF.");
    try {
      const bucket = createClient().storage.from("practice-files");
      for (const [i, file] of files.entries()) {
        if (uploaded.current.has(file)) continue;
        setStatus(`Subiendo archivo ${i + 1} de ${files.length}…`);
        const path = `${userId}/${practiceId}/${crypto.randomUUID()}.${FILE_TYPES[file.type]}`;
        const { error: failure } = await bucket.upload(path, file, { contentType: file.type });
        if (failure) throw failure;
        uploaded.current.set(file, path);
      }
      setStatus("Entregando…");
      const result = await submitPractice({ practiceId, note, paths: files.map((f) => uploaded.current.get(f)!) });
      setError(result.error);
    } catch {
      setError("No se ha podido subir. Comprueba tu conexión y vuelve a pulsar «Entregar práctica».");
    }
    setStatus(undefined);
  }

  const busy = status !== undefined;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
      className="max-w-xl space-y-6"
    >
      <div>
        <label htmlFor="archivos" className="mb-1.5 block font-semibold">Fotos, vídeos o PDF de tu trabajo</label>
        <input
          id="archivos"
          type="file"
          multiple
          accept={Object.keys(FILE_TYPES).join(",")}
          disabled={busy}
          aria-describedby="archivos-nota"
          onChange={(event) => {
            if (event.target.files) add(event.target.files);
            event.target.value = "";
          }}
          className="w-full rounded-md border border-tinta-suave bg-hueso-claro p-2 file:mr-4 file:min-h-10 file:rounded-full file:border-0 file:bg-negro file:px-4 file:font-semibold file:text-oro-claro"
        />
        <p id="archivos-nota" className="mt-1.5 text-sm text-tinta-suave">
          Hasta {MAX_FILES} archivos de {MAX_MB} MB cada uno.
        </p>
        {files.length > 0 && (
          <ul aria-label="Archivos elegidos" className="mt-3 divide-y divide-hueso-hondo border-y border-hueso-hondo">
            {files.map((file, i) => (
              <li key={i} className="flex items-center justify-between gap-4 py-1">
                <span className="min-w-0 truncate">{file.name}</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setFiles(files.filter((f) => f !== file))}
                  className="min-h-11 shrink-0 px-2 font-semibold underline underline-offset-4 disabled:opacity-60"
                >
                  Quitar<span className="sr-only"> {file.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <label htmlFor="comentario" className="mb-1.5 block font-semibold">Comentario (opcional)</label>
        <textarea
          id="comentario"
          rows={4}
          maxLength={MAX_NOTE}
          value={note}
          disabled={busy}
          onChange={(event) => setNote(event.target.value)}
          className="w-full rounded-md border border-tinta-suave bg-hueso-claro px-3 py-2"
        />
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" disabled={busy}>{status ?? "Entregar práctica"}</Button>
      <p role="status" className="sr-only">{status}</p>
    </form>
  );
}
