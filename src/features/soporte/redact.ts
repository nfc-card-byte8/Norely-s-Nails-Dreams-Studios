/** Quita de un mensaje de error lo que pueda señalar a una persona o abrir una puerta. */
export function redact(message: string): string {
  return message
    .replace(/[^\s@<>"'()=]+@[^\s@<>"'()]+\.[a-z]{2,}/gi, "[correo]")
    .replace(/\beyJ[\w-]+(?:\.[\w-]+)*/g, "[clave]")
    .replace(/\b(?:sb|sk|pk|rk|whsec)_\w+/g, "[clave]")
    .replace(/\bBearer\s+\S+/gi, "Bearer [clave]")
    .replace(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi, "[id]")
    .replace(/(https?:\/\/[^\s?#"']+)[?#][^\s"']*/g, "$1")
    .replace(/\d{6,}/g, "[número]")
    .slice(0, 500);
}
