"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Field, Notice } from "@/components/ui";
import { Area, Select } from "./fields";
import { categoryLabels } from "./labels";
import { createTicket, replyAsSupport, replyToTicket } from "./ticket-actions";

export function NewTicketForm({ code }: { code?: string }) {
  const [state, action] = useActionState(createTicket, {
    values: code ? { subject: "Una página no carga", description: `Código del error: ${code}\n\n` } : undefined,
  });
  return (
    <form action={action} className="max-w-xl space-y-5">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Select
        // React vuelve al valor inicial al enviar; con la clave conserva lo elegido.
        key={state.values?.category}
        label="¿Sobre qué es?"
        name="category"
        options={categoryLabels}
        defaultValue={state.values?.category ?? (code ? "other" : "classes")}
      />
      <Field
        label="Resumen"
        name="subject"
        maxLength={120}
        required
        defaultValue={state.values?.subject}
        error={state.fields?.subject?.[0]}
      />
      <Area
        label="¿Qué ha pasado?"
        name="description"
        rows={6}
        maxLength={4000}
        required
        defaultValue={state.values?.description}
        error={state.fields?.description?.[0]}
      />
      <SubmitButton pending="Enviando…">Enviar a soporte</SubmitButton>
    </form>
  );
}

export function ReplyForm({ ticket, support = false }: { ticket: string; support?: boolean }) {
  const [state, action] = useActionState(support ? replyAsSupport : replyToTicket, {});
  return (
    <form key={state.sent} action={action} className="space-y-4">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <input type="hidden" name="ticket" value={ticket} />
      <Area
        label={support ? "Respuesta" : "Añadir un mensaje"}
        name="body"
        rows={4}
        maxLength={4000}
        required
        defaultValue={state.values?.body}
        error={state.fields?.body?.[0]}
      />
      {support && (
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" name="internal" className="size-5 accent-oro-hondo" />
          Nota interna: solo la ve soporte
        </label>
      )}
      <SubmitButton pending="Enviando…">Enviar</SubmitButton>
    </form>
  );
}
