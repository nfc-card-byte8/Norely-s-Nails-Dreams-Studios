import "server-only";
import Stripe from "stripe";

let client: Stripe | undefined;

/** Nulo mientras no estén las claves: entonces no se puede pagar en línea. */
export function getStripe() {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY;
  if (!secretKey || !publishableKey) return null;
  // Las pruebas en navegador levantan un Stripe simulado en este puerto.
  const mockPort = process.env.STRIPE_MOCK_PORT;
  client ??= new Stripe(secretKey, mockPort ? { protocol: "http", host: "127.0.0.1", port: mockPort } : {});
  return { stripe: client, publishableKey };
}
