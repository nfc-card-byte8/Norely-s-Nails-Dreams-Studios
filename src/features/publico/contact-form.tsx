"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Field, Notice } from "@/components/ui";
import { sendContactRequest, type ContactState } from "./actions";

const EMPTY: ContactState = {};
const CONTROL = "w-full rounded-md border bg-hueso-claro px-3 py-2";

export function ContactForm({ courses, course }: { courses: { slug: string; title: string }[]; course?: string }) {
  const [state, action] = useActionState(sendContactRequest, EMPTY);
  if (state.done) {
    return <Notice>Hemos recibido tu consulta. Te responderemos a {state.values?.email}.</Notice>;
  }
  const { values, fields } = state;
  const messageError = fields?.message?.[0];
  return (
    <form action={action} noValidate className="space-y-5">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Field label="Nombre" name="name" autoComplete="name" required defaultValue={values?.name} error={fields?.name?.[0]} />
      <Field label="Correo" name="email" type="email" autoComplete="email" required defaultValue={values?.email} error={fields?.email?.[0]} />
      <Field label="Teléfono (opcional)" name="phone" type="tel" autoComplete="tel" defaultValue={values?.phone} error={fields?.phone?.[0]} />
      {courses.length > 0 && (
        <div>
          <label htmlFor="course" className="mb-1.5 block font-semibold">Curso que te interesa</label>
          {/* La clave lo vuelve a crear tras un error: React no reaplica defaultValue en un select. */}
          <select key={values?.course} id="course" name="course" defaultValue={values?.course ?? course} className={`${CONTROL} min-h-11 border-tinta-suave`}>
            <option value="">Todavía no lo sé</option>
            {courses.map(({ slug, title }) => (
              <option key={slug} value={slug}>{title}</option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label htmlFor="message" className="mb-1.5 block font-semibold">Tu consulta</label>
        <textarea
          id="message"
          name="message"
          rows={5}
          required
          defaultValue={values?.message}
          aria-invalid={messageError ? true : undefined}
          aria-describedby={messageError ? "message-nota" : undefined}
          className={`${CONTROL} ${messageError ? "border-lacre" : "border-tinta-suave"}`}
        />
        {messageError && <p id="message-nota" className="mt-1.5 text-sm text-lacre">{messageError}</p>}
      </div>
      <div hidden>
        <label htmlFor="website">No rellenes este campo</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <SubmitButton pending="Enviando…" className="w-full sm:w-auto">Enviar consulta</SubmitButton>
      <p className="text-sm text-tinta-suave">Usaremos estos datos solo para responder a tu consulta.</p>
    </form>
  );
}
