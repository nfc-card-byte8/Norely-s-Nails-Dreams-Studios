import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import type { APIRequestContext, Page } from "@playwright/test";
import Stripe from "stripe";

type FakeSession = Record<string, unknown> & { id: string; status: string; payment_status: string };

type FakeObject = Record<string, unknown> & { id: string };

/** Lo mínimo de la API de Stripe que usa la app: cobros, cuotas, facturas y portal. */
export function startFakeStripe() {
  const sessions = new Map<string, FakeSession>();
  const objects = new Map<string, FakeObject>();
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    const reply = (status: number, data: unknown) => {
      res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(data));
    };
    if (req.url!.startsWith("/v1/billing_portal/configurations")) {
      return reply(200, req.method === "GET" ? { object: "list", data: [] } : { id: "bpc_1" });
    }
    if (req.url!.startsWith("/v1/billing_portal/sessions")) {
      return reply(200, { id: "bps_1", url: `${new URLSearchParams(body).get("return_url")}?portal=${new URLSearchParams(body).get("customer")}` });
    }
    const [, objectId] = req.url!.match(/^\/v1\/(?:subscriptions|invoices)\/(\w+)/) ?? [];
    if (objectId) return reply(200, objects.get(objectId));
    const [, id, action] = req.url!.match(/^\/v1\/checkout\/sessions(?:\/(\w+))?(?:\/(\w+))?/) ?? [];
    if (req.method === "POST" && !id) {
      const params = new URLSearchParams(body);
      let total = 0;
      for (let i = 0; params.has(`line_items[${i}][quantity]`); i++) {
        total += Number(params.get(`line_items[${i}][quantity]`)) * Number(params.get(`line_items[${i}][price_data][unit_amount]`));
      }
      const session: FakeSession = {
        id: `cs_test_${randomUUID().replaceAll("-", "")}`,
        object: "checkout.session",
        status: "open",
        payment_status: "unpaid",
        amount_total: total,
        payment_intent: null,
        mode: params.get("mode"),
        interval: params.get("line_items[0][price_data][recurring][interval]"),
        metadata: Object.fromEntries(
          ["payment_id", "subscription_id", "user_id"].flatMap((key) => {
            const value = params.get(`metadata[${key}]`);
            return value ? [[key, value]] : [];
          }),
        ),
        return_url: params.get("return_url"),
      };
      session.client_secret = `${session.id}_secret_x`;
      sessions.set(session.id, session);
      return reply(200, session);
    }
    const session = id && sessions.get(id);
    if (!session) return reply(404, { error: { type: "invalid_request_error", message: "No such session" } });
    if (action === "expire") {
      if (session.status !== "open") return reply(400, { error: { type: "invalid_request_error", message: "Not open" } });
      session.status = "expired";
    }
    return reply(200, session);
  });
  server.listen(Number(process.env.STRIPE_MOCK_PORT), "127.0.0.1");

  return {
    last: () => [...sessions.values()].at(-1)!,
    /** Como si se hubiera pagado en el formulario de Stripe. */
    pay(session: FakeSession, extra: object = {}) {
      Object.assign(session, { status: "complete", payment_status: "paid", payment_intent: `pi_${randomUUID()}` }, extra);
    },
    /** Cobra un mes: crea la cuota la primera vez y siempre una factura nueva. */
    payMonth(session: FakeSession, periodEnd: Date) {
      const end = Math.floor(periodEnd.getTime() / 1000);
      const invoice: FakeObject = {
        id: `in_${randomUUID().replaceAll("-", "")}`,
        status: "paid",
        amount_paid: session.amount_total,
        lines: { data: [{ period: { end } }] },
        payments: { data: [{ status: "paid", payment: { type: "payment_intent", payment_intent: `pi_${randomUUID()}` } }] },
      };
      const subscription: FakeObject = {
        id: String(session.subscription ?? `sub_${randomUUID().replaceAll("-", "")}`),
        status: "active",
        customer: "cus_prueba",
        cancel_at: null,
        cancel_at_period_end: false,
        items: { data: [{ current_period_end: end }] },
        latest_invoice: invoice.id,
        metadata: session.metadata,
      };
      objects.set(invoice.id, invoice).set(subscription.id, subscription);
      Object.assign(session, { status: "complete", payment_status: "paid", subscription: subscription.id });
      return { subscription, invoice: { id: invoice.id, parent: { subscription_details: { subscription: subscription.id } } } };
    },
    returnUrl: (session: FakeSession) => String(session.return_url).replace("{CHECKOUT_SESSION_ID}", session.id),
    close: () => server.close(),
  };
}

/** Envía un aviso firmado como lo haría Stripe. */
export async function sendEvent(request: APIRequestContext, type: string, object: object, options: { id?: string; secret?: string } = {}) {
  const payload = JSON.stringify({ id: options.id ?? `evt_${randomUUID()}`, object: "event", type, data: { object } });
  const signature = Stripe.webhooks.generateTestHeaderString({
    payload,
    secret: options.secret ?? process.env.STRIPE_WEBHOOK_SECRET!,
  });
  const response = await request.post("/api/webhooks/stripe", {
    data: payload,
    headers: { "stripe-signature": signature, "content-type": "application/json" },
  });
  return response.status();
}

/** Sustituye el formulario de js.stripe.com por un texto con el identificador del cobro. */
export async function fakeStripeForm(page: Page) {
  await page.route("https://js.stripe.com/**", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `window.Stripe = Object.assign(() => ({
        _registerWrapper() {}, registerAppInfo() {}, elements() {}, createToken() {},
        createPaymentMethod() {}, confirmCardPayment() {},
        createEmbeddedCheckoutPage: async ({ clientSecret }) => ({
          mount(el) { el.textContent = "Formulario de Stripe " + clientSecret; }, unmount() {}, destroy() {},
        }),
      }), { version: "simulada" });`,
    }),
  );
}
