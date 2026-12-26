"use client";

import { useState, useTransition } from "react";
import { Button, Notice } from "@/components/ui";
import { setLessonDone } from "./actions";

export function DoneButton({ lessonId, done }: { lessonId: string; done: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <div className="space-y-3">
      <Button
        variant={done ? "linea" : "negro"}
        disabled={pending}
        onClick={() =>
          start(async () => {
            const result = await setLessonDone(lessonId, !done).catch(() => ({ error: "No hay conexión. Prueba otra vez." }));
            setError(result.error);
          })
        }
      >
        {pending ? "Guardando…" : done ? "Marcar como pendiente" : "He terminado esta clase"}
      </Button>
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
