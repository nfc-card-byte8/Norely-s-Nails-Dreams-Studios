import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { inviteClient } from "@/features/admin/clientes/actions";
import { ActionForm, TextField } from "@/features/admin/form";
import { adminClient } from "@/features/admin/server";
import { Trail } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Añadir cliente" };

export default async function NewClientPage() {
  await adminClient();
  return (
    <>
      <Trail items={[{ href: "/admin/clientes", label: "Clientes" }]} />
      <PageHeader title="Añadir cliente"><p>Recibirá un correo para elegir su contraseña.</p></PageHeader>
      <div className="max-w-xl">
        <ActionForm action={inviteClient} submit="Enviar invitación" pending="Enviando…">
          <TextField label="Nombre y apellidos" name="full_name" autoComplete="off" hint="Así aparecerá en sus certificados." />
          <TextField label="Correo" name="email" type="email" autoComplete="off" />
          <TextField label="Teléfono (opcional)" name="phone" type="tel" autoComplete="off" />
        </ActionForm>
      </div>
    </>
  );
}
