import { z } from "zod";

export const contactSchema = z.object({
  name: z.string().min(2, "Escribe tu nombre.").max(120, "El nombre es demasiado largo."),
  email: z.email("Escribe un correo válido, como nombre@correo.com.").max(254, "El correo es demasiado largo."),
  phone: z
    .string()
    .max(30, "El teléfono es demasiado largo.")
    .regex(/^(\+?[\d\s().-]{6,})?$/, "Escribe un teléfono válido o deja el campo vacío."),
  course: z.string(),
  message: z.string().min(1, "Cuéntanos qué quieres saber.").max(2000, "Resume tu mensaje en 2000 caracteres."),
});
