# Norely's Nails Dreams Studios

App web de la academia: web pública, área de alumnas, administración, tienda y soporte técnico.
Next.js 16, Supabase (cuentas, base de datos y archivos) y Tailwind 4.

## Ponerla en marcha

Hace falta Node 22 y Docker.

```bash
npm install
npm run db:start        # base de datos local; escribe las claves que piden las variables
cp .env.example .env.local
npm run dev
```

Los correos locales se leen en http://127.0.0.1:54324.

La primera cuenta de administración se nombra desde el editor SQL de Supabase, después de registrarla:

```sql
update public.profiles set role = 'admin' where email = '...';
```

A partir de ahí, administración nombra al resto con `set_user_role`.

## Comprobaciones

| Orden | Qué comprueba |
| --- | --- |
| `npm run lint`, `npm run typecheck`, `npm test` | Código |
| `npm run db:test` | Permisos de la base de datos |
| `npm run e2e` | Registro, acceso y roles en un navegador (con la base local) |

## Publicarla

1. En Supabase, aplicar `supabase/migrations`, poner la dirección de la web en *Authentication > URL Configuration*
   y copiar los correos de `supabase/templates` en *Authentication > Emails*. Los enlaces de los correos dependen de
   esas plantillas.
2. En Supabase, configurar un servidor de correo propio (SMTP). El que trae solo sirve para pruebas.
3. En Vercel, importar el repositorio y definir las variables de `.env.example`.

## Cobrar con Stripe

Mientras falten las claves, la web funciona y avisa de que el pago en línea no está activo. Los pagos son únicos y el
acceso que abren no caduca.

1. En Stripe, con el modo de prueba activado, copiar las dos claves de *Desarrolladores > Claves de API* en
   `STRIPE_PUBLISHABLE_KEY` y `STRIPE_SECRET_KEY`.
2. En *Desarrolladores > Webhooks*, añadir `https://<dirección de la web>/api/webhooks/stripe` con los eventos
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`,
   `checkout.session.expired` y `charge.refunded`. Copiar su secreto en `STRIPE_WEBHOOK_SECRET`.
3. Pagar con la tarjeta de prueba `4242 4242 4242 4242`, cualquier fecha futura y cualquier CVC.
4. Para cobrar de verdad, repetir los pasos 1 y 2 con el modo de prueba desactivado.

Las devoluciones se hacen en el panel de Stripe. Una devolución completa retira el acceso o marca el pedido como
devuelto; una parcial no cambia nada en la web.

La tienda envía solo a España, sin gastos de envío (`src/features/tienda/actions.ts`).

La clave de soporte va únicamente en `SUPPORT_ACCESS_KEY`. Este repositorio es público: no la escribas aquí.
