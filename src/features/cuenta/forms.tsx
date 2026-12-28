"use client";

import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Field, Notice } from "@/components/ui";
import { requestPasswordReset, signIn, signUp, updatePassword, type FormState } from "./actions";

const LINK = "font-semibold text-oro-hondo underline underline-offset-4";
const EMPTY: FormState = {};

export function SignInForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signIn, EMPTY);
  return (
    <form action={action} noValidate className="space-y-5">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {next && <input type="hidden" name="next" value={next} />}
      <Field label="Correo" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} error={state.fields?.email?.[0]} />
      <Field label="Contraseña" name="password" type="password" autoComplete="current-password" required error={state.fields?.password?.[0]} />
      <SubmitButton pending="Entrando…" className="w-full">Entrar</SubmitButton>
      <p><Link href="/recuperar" className={LINK}>He olvidado mi contraseña</Link></p>
      <p>¿Aún no tienes cuenta? <Link href="/registro" className={LINK}>Crear cuenta</Link></p>
    </form>
  );
}

export function SignUpForm() {
  const [state, action] = useActionState(signUp, EMPTY);
  if (state.done) {
    return (
      <div className="space-y-5">
        <Notice>
          Revisa tu correo {state.values?.email} y pulsa el enlace para activar la cuenta. Si no llega en unos minutos,
          mira en la carpeta de spam.
        </Notice>
        {/* Se dice siempre, exista o no la cuenta, para no revelar quién la tiene. */}
        <p className="text-tinta-suave">
          Si ya te habías registrado antes con este correo, sigue valiendo la contraseña de la primera vez. ¿No la
          recuerdas? <Link href="/recuperar" className={LINK}>Crea una nueva</Link>
        </p>
      </div>
    );
  }
  return (
    <form action={action} noValidate className="space-y-5">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Field label="Nombre y apellidos" name="full_name" autoComplete="name" required hint="Así aparecerá en tus certificados." defaultValue={state.values?.full_name} error={state.fields?.full_name?.[0]} />
      <Field label="Correo" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} error={state.fields?.email?.[0]} />
      <Field label="Contraseña" name="password" type="password" autoComplete="new-password" required hint="Al menos 8 caracteres." error={state.fields?.password?.[0]} />
      <SubmitButton pending="Creando cuenta…" className="w-full">Crear cuenta</SubmitButton>
      <p>¿Ya tienes cuenta? <Link href="/entrar" className={LINK}>Entrar</Link></p>
    </form>
  );
}

export function ResetRequestForm() {
  const [state, action] = useActionState(requestPasswordReset, EMPTY);
  if (state.done) {
    return <Notice>Si hay una cuenta con {state.values?.email}, recibirás un enlace para crear una contraseña nueva.</Notice>;
  }
  return (
    <form action={action} noValidate className="space-y-5">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Field label="Correo" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} error={state.fields?.email?.[0]} />
      <SubmitButton pending="Enviando…" className="w-full">Enviar enlace</SubmitButton>
      <p><Link href="/entrar" className={LINK}>Volver a entrar</Link></p>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, action] = useActionState(updatePassword, EMPTY);
  return (
    <form action={action} noValidate className="space-y-5">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Field label="Contraseña nueva" name="password" type="password" autoComplete="new-password" required hint="Al menos 8 caracteres." error={state.fields?.password?.[0]} />
      <SubmitButton pending="Guardando…" className="w-full">Guardar contraseña</SubmitButton>
    </form>
  );
}
