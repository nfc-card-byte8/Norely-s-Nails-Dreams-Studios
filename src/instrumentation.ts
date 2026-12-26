import type { Instrumentation } from "next";

/** Cada error del servidor queda en Soporte > Errores. Se guarda la ruta del archivo, no la dirección visitada. */
export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { recordError } = await import("@/features/soporte/record-error");
  await recordError(error, context.routePath, context.routeType);
};
