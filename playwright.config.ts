import { defineConfig } from "@playwright/test";

// Necesita la base de datos local (`npm run db:start`) y .env.local.
process.loadEnvFile(".env.local");

// Los pagos se prueban contra un Stripe simulado (e2e/stripe.ts), nunca con claves reales.
const stripeEnv = {
  STRIPE_MOCK_PORT: "12120",
  STRIPE_PUBLISHABLE_KEY: "pk_test_simulada",
  STRIPE_SECRET_KEY: "sk_test_simulada",
  STRIPE_WEBHOOK_SECRET: "whsec_simulado",
};
Object.assign(process.env, stripeEnv);

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  use: { baseURL: "http://localhost:3000", locale: "es-ES" },
  webServer: {
    command: "npm run build && npm run start",
    env: stripeEnv,
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
