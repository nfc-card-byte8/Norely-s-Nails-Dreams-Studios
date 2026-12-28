<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Cómo está organizada la app

Interfaz en español. Código en inglés; rutas y carpetas de área en español.

| Área | Rutas | Código propio | Quién entra |
| --- | --- | --- | --- |
| Web pública | `src/app/(publico)` | `src/features/publico` | Cualquiera |
| Cuenta | `src/app/(acceso)` | `src/features/cuenta` | Cualquiera |
| Alumnas | `src/app/alumna` | `src/features/alumna` | `client`, `admin` |
| Administración | `src/app/admin` | `src/features/admin` | `admin` |
| Pagos y tienda | `src/app/(publico)/{tienda,pagar,pago}`, `src/app/api/webhooks` | `src/features/pagos`, `src/features/tienda` | Según la página |
| Soporte | `src/app/soporte` | `src/features/soporte` | `support` o `admin`, y además la clave |
| Ayuda | `src/app/ayuda` | `src/features/soporte` | Cualquier cuenta: avisa a soporte y ve sus respuestas |

Trabaja dentro de tu área. `src/components`, `src/lib` y las migraciones ya aplicadas son comunes: cámbialas solo si
hace falta, en un cambio pequeño. El menú de cada área está en su `nav.ts`.

## Permisos

- Empieza cada página, acción de servidor y ruta privada con `requireUser`, `requireRole` o `requireSupport`
  (`src/lib/auth/session.ts`). El control del layout no basta.
- La base de datos vuelve a comprobarlo todo con RLS. Usa `createClient` de `src/lib/supabase/server.ts`.
- `createAdminClient` se salta los permisos. Solo para el webhook de Stripe, el formulario de contacto
  (no hay sesión) o después de comprobar el rol.
- «Estar al día» es tener una fila vigente en `access_grants`. Pagos la crea o amplía `expires_at`; una devolución
  rellena `revoked_at`. `can_access_lesson` y `can_access_module` responden por la persona conectada.
- Un acceso vigente ignora `published` en lo comprado y en lo que lo contiene, no en lo que hay dentro. Lo que se
  vende y se enseña en la web pública filtra siempre por `published`.
- El nivel se completa con todas sus clases en `lesson_progress`. Solo entonces se admiten entregas, y solo con todas
  las prácticas aprobadas se admite un certificado. `level_status` devuelve ambas cosas.

## Errores

- Lanza los errores que no esperas (`if (error) throw error`): `src/instrumentation.ts` los anota en Soporte > Errores.
- No pongas datos personales en el mensaje. `redact` quita correos, claves e identificadores, pero no nombres.

## Área de alumnas

- `PaymentSlot` (`src/features/alumna/payment-slot.tsx`) sale cuando un contenido está cerrado. Es el punto donde va la
  ventana de pago.
- `accessible_modules` da los módulos abiertos de la persona conectada, y `submit_practice` entrega práctica y archivos
  a la vez.
- El texto de las clases, los enunciados y los comentarios se muestran como texto plano con sus saltos de línea.
- Las guías se descargan por `/alumna/guias/[id]`, que protege el PDF contra cambios. Se guardan sin proteger.
- Los vídeos externos de YouTube y Vimeo se ven dentro de la clase; un enlace a MP4 o WebM, en el reproductor; otro, en
  una pestaña nueva.

## Base de datos

- Cada cambio es una migración nueva (`npx supabase migration new nombre`). Las tablas nuevas no se exponen solas:
  activa RLS, concede permisos y añade pruebas en `supabase/tests`.
- Después, `npm run db:types`.
- `price_cents` y `monthly_price_cents` nulos significan «A consultar»; usa `formatPrice` o `formatPrices`.
- Los archivos van en depósitos privados con las rutas que indica el final de la migración base. Se entregan con
  enlaces firmados de corta duración. En el plan gratuito cada archivo admite 50 MB; un vídeo mayor va como
  `source = 'external'`.

## Panel de administración

- Los formularios usan `ActionForm` y sus campos (`src/features/admin/form.tsx`); lo que borra, `ConfirmButton`.
- Crear, ordenar y eliminar contenido pasa por `create_content`, `move_content` y `delete_content`. Un tipo nuevo se añade
  en `private.content_table` y en `src/features/admin/contenido/kinds.ts`.
- Los archivos van del navegador al depósito con un permiso firmado, sin pasar por el servidor.

## Pagos

- Para cobrar contenido, enlaza a `/pagar/{course|level|module}/{id}?volver=/ruta` o usa `CoursePayment`.
- El importe sale siempre de la base de datos. Un pago nace `pending` y solo lo cambian `settle_payment`,
  `fail_payment` y `refund_payment`, que se pueden repetir sin efecto. Las llaman el webhook y `/pago/resultado`.
- Una cuota mensual es una fila de `subscriptions`. `syncSubscription` lee siempre su estado actual en Stripe; cada
  factura pagada crea un pago y amplía el único `access_grants` de esa cuota, con dos días de margen.
- `create_order` descuenta `products.stock` al empezar la compra; si no se paga, `fail_payment` lo devuelve.
- `e2e/stripe.ts` simula Stripe. No comprueba el formulario real: eso se prueba con claves de prueba.

## Diseño

Elegante, minimalista y femenino: fondo hueso, mucho aire, trazos finos dorados y negro solo para texto, botones y pie
(variables en `src/app/globals.css`). El rojo `lacre` es solo para errores y borrados. Sobre hueso,
el texto dorado usa `oro-hondo`. `Nail` es la firma visual: una uña que se esmalta para mostrar avance. Botones, campos,
avisos y estados vacíos están en `src/components/ui.tsx`.
