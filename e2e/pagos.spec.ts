import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createUser, db, signIn } from "./cuentas";
import { fakeStripeForm, sendEvent, startFakeStripe } from "./stripe";

let stripe: ReturnType<typeof startFakeStripe>;
test.beforeAll(() => { stripe = startFakeStripe(); });
test.afterAll(() => { stripe.close(); });

async function must<T>(query: PromiseLike<{ data: T; error: unknown }>) {
  const { data, error } = await query;
  if (error) throw error;
  return data as NonNullable<T>;
}

async function createCourse(priceCents: number | null, monthlyPriceCents: number | null = null) {
  const slug = `curso-${randomUUID()}`;
  return must(
    db.from("courses").insert({ slug, title: "Manicura de prueba", published: true, price_cents: priceCents, monthly_price_cents: monthlyPriceCents }).select().single(),
  );
}

async function userId(email: string) {
  return (await must(db.from("profiles").select("id").eq("email", email).single())).id;
}

const activeGrants = async (courseId: string) =>
  (await must(db.from("access_grants").select("id").eq("course_id", courseId).is("revoked_at", null))).length;

test("pagar un curso abre el contenido, y devolverlo lo cierra", async ({ page, request }) => {
  await fakeStripeForm(page);
  const course = await createCourse(12000);
  const email = await createUser("client");
  const path = `/pagar/course/${course.id}?volver=/alumna`;

  await page.goto(path);
  await expect(page).toHaveURL(/\/entrar\?next=/);
  await signIn(page, email);
  await expect(page).toHaveURL(/\/alumna$/);
  await page.goto(path);

  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /Pagar 120,00/ }).click();
  await expect(dialog.getByText("Formulario de Stripe")).toBeVisible();
  const first = stripe.last();
  expect(first.amount_total).toBe(12000);
  expect(await activeGrants(course.id)).toBe(0);

  // Cerrar y volver a empezar caduca el primer intento.
  await dialog.getByRole("button", { name: "Cerrar" }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole("button", { name: "Ver opciones de pago" }).click();
  await dialog.getByRole("button", { name: /Pagar 120,00/ }).click();
  await expect(dialog.getByText("Formulario de Stripe")).toBeVisible();
  expect(first.status).toBe("expired");
  const session = stripe.last();
  expect(session.id).not.toBe(first.id);

  stripe.pay(session);
  await page.goto(stripe.returnUrl(session));
  await expect(page.getByRole("heading", { name: "Pago recibido" })).toBeVisible();
  // El webhook llega después, dos veces, y no duplica nada.
  const id = `evt_${randomUUID()}`;
  expect(await sendEvent(request, "checkout.session.completed", session, { id })).toBe(200);
  expect(await sendEvent(request, "checkout.session.completed", session, { id })).toBe(200);
  expect(await activeGrants(course.id)).toBe(1);

  await page.getByRole("link", { name: "Ir a las clases" }).click();
  await expect(page.getByRole("heading", { name: "Manicura de prueba" })).toBeVisible();
  await page.goto(path);
  await expect(page.getByText("Ya lo tienes pagado.")).toBeVisible();

  const charge = { object: "charge", payment_intent: session.payment_intent };
  expect(await sendEvent(request, "charge.refunded", { ...charge, refunded: false })).toBe(200);
  expect(await activeGrants(course.id)).toBe(1);
  expect(await sendEvent(request, "charge.refunded", { ...charge, refunded: true })).toBe(200);
  expect(await activeGrants(course.id)).toBe(0);
});

test("un curso sin precio no se puede pagar", async ({ page }) => {
  const course = await createCourse(null);
  await signIn(page, await createUser("client"));
  await expect(page).toHaveURL(/\/alumna$/);
  await page.goto(`/pagar/course/${course.id}`);
  await expect(page.getByRole("dialog").getByText("Precio a consultar")).toBeVisible();
  await expect(page.getByRole("dialog").getByRole("button", { name: /Pagar/ })).toHaveCount(0);
});

test("nadie ve ni aprovecha el pago de otra persona, ni un aviso sin firma válida", async ({ page, request }) => {
  await fakeStripeForm(page);
  const course = await createCourse(5000);
  await signIn(page, await createUser("client"));
  await expect(page).toHaveURL(/\/alumna$/);
  await page.goto(`/pagar/course/${course.id}`);
  await page.getByRole("dialog").getByRole("button", { name: /Pagar 50,00/ }).click();
  await expect(page.getByText("Formulario de Stripe")).toBeVisible();
  const session = stripe.last();
  stripe.pay(session);

  expect(await sendEvent(request, "checkout.session.completed", session, { secret: "whsec_otro" })).toBe(400);
  expect(await activeGrants(course.id)).toBe(0);

  await page.getByRole("dialog").getByRole("button", { name: "Cerrar" }).click();
  await page.getByRole("button", { name: "Salir" }).click();
  await signIn(page, await createUser("client"));
  await expect(page).toHaveURL(/\/alumna$/);
  expect((await page.goto(stripe.returnUrl(session)))?.status()).toBe(404);
});

test("comprar en la tienda: cesta, pago, pedido y existencias", async ({ page, request }) => {
  await fakeStripeForm(page);
  const name = `Lima ${randomUUID().slice(0, 6)}`;
  const product = await must(
    db.from("products").insert({ slug: randomUUID(), name, price_cents: 450, stock: 2, published: true }).select().single(),
  );
  const stock = async () => (await must(db.from("products").select("stock").eq("id", product.id).single())).stock;

  await page.goto(`/tienda/${product.slug}`);
  const add = page.getByRole("button", { name: `Añadir ${name} a la cesta` });
  await add.click();
  await add.click();
  await expect(add).toBeDisabled();
  await page.getByRole("link", { name: "Cesta (2)" }).click();
  await expect(page.getByText(/Total: 9,00/)).toBeVisible();
  await page.getByRole("link", { name: "Entrar para pagar" }).click();
  const email = await createUser("client");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill("Una-clave-larga-7");
  await page.getByRole("button", { name: "Entrar" }).click();

  await page.getByRole("button", { name: "Pagar", exact: true }).click();
  await expect(page.getByText("Formulario de Stripe")).toBeVisible();
  expect(await stock()).toBe(0);
  const abandoned = stripe.last();
  abandoned.status = "expired";
  expect(await sendEvent(request, "checkout.session.expired", abandoned)).toBe(200);
  expect(await stock()).toBe(2);

  await page.reload();
  await page.getByRole("button", { name: "Pagar", exact: true }).click();
  await expect(page.getByText("Formulario de Stripe")).toBeVisible();
  const session = stripe.last();
  expect(session.amount_total).toBe(900);
  stripe.pay(session, {
    customer_details: { phone: "+34600000000" },
    collected_information: {
      shipping_details: {
        name: "Ana Prueba",
        address: { line1: "Calle Mayor 1", line2: null, city: "Madrid", state: "Madrid", postal_code: "28001", country: "ES" },
      },
    },
  });
  await page.goto(stripe.returnUrl(session));
  await expect(page.getByText("Tu pedido está confirmado.")).toBeVisible();
  expect(await stock()).toBe(0);
  const [order] = await must(db.from("orders").select("status, shipping").eq("user_id", await userId(email)).eq("status", "paid"));
  expect(order.shipping).toMatchObject({ name: "Ana Prueba", phone: "+34600000000", address: { postal_code: "28001" } });

  await page.getByRole("link", { name: "Ver mis pedidos" }).click();
  await expect(page.getByText(`2 × ${name}`)).toBeVisible();
  await expect(page.getByText("Pagado, en preparación")).toBeVisible();
  await expect(page.getByRole("link", { name: "Cesta", exact: true })).toBeVisible();
});

test("cuota mensual: abre, se renueva, falla, se gestiona y termina", async ({ page, request }) => {
  await fakeStripeForm(page);
  const course = await createCourse(12000, 2500);
  const day = 24 * 60 * 60 * 1000;
  const expiry = async () =>
    new Date((await must(db.from("access_grants").select("expires_at").eq("course_id", course.id).single())).expires_at!).getTime();

  await page.goto(`/cursos/${course.slug}`);
  await expect(page.getByText(/120,00.€ o 25,00.€ al mes/)).toBeVisible();
  await signIn(page, await createUser("client"));
  await expect(page).toHaveURL(/\/alumna$/);
  const path = `/pagar/course/${course.id}`;
  await page.goto(path);
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /25,00.€ al mes/ }).click();
  await expect(dialog.getByText("Formulario de Stripe")).toBeVisible();
  const session = stripe.last();
  expect(session).toMatchObject({ mode: "subscription", interval: "month", amount_total: 2500 });

  const { subscription } = stripe.payMonth(session, new Date(Date.now() + 30 * day));
  await page.goto(stripe.returnUrl(session));
  await expect(page.getByRole("heading", { name: "Pago recibido" })).toBeVisible();
  expect(await sendEvent(request, "checkout.session.completed", session)).toBe(200);
  expect(await activeGrants(course.id)).toBe(1);
  const first = await expiry();

  const { invoice, subscription: renewed } = stripe.payMonth(session, new Date(Date.now() + 60 * day));
  expect(renewed.id).toBe(subscription.id);
  expect(await sendEvent(request, "invoice.paid", invoice)).toBe(200);
  expect(await activeGrants(course.id)).toBe(1);
  expect(Math.round((await expiry() - first) / day)).toBe(30);

  // Falla un cobro y vence el acceso: no se puede abrir otra cuota encima.
  renewed.status = "past_due";
  expect(await sendEvent(request, "customer.subscription.updated", renewed)).toBe(200);
  await must(
    db.from("access_grants").update({ starts_at: new Date(Date.now() - 9 * day).toISOString(), expires_at: new Date(Date.now() - day).toISOString() }).eq("course_id", course.id).select(),
  );
  await page.goto(path);
  await dialog.getByRole("button", { name: /Pagar 120,00/ }).click();
  await expect(dialog.getByText("Tienes una cuota en marcha sin cobrar.")).toBeVisible();

  await page.goto("/alumna/cuotas");
  await expect(page.getByText("No hemos podido cobrar la última cuota.")).toBeVisible();
  await page.getByRole("button", { name: "Cambiar tarjeta o darme de baja" }).click();
  await expect(page).toHaveURL(/portal=cus_prueba/);

  renewed.status = "canceled";
  expect(await sendEvent(request, "customer.subscription.deleted", renewed)).toBe(200);
  await page.goto("/alumna/cuotas");
  await expect(page.getByText("Terminada")).toBeVisible();
});
