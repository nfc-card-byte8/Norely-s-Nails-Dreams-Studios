/** «3 de marzo de 2027», en la hora de la academia. */
export function longDate(iso: string) {
  return new Date(iso).toLocaleDateString("es-ES", { dateStyle: "long", timeZone: "Europe/Madrid" });
}
