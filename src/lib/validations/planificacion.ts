import { z } from "zod";

export const planificacionDiaSchema = z.object({
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida"),
  entrena: z.boolean(),
  hora: z
    .string()
    .regex(/^\d{2}:\d{2}(:\d{2})?$/, "Hora no válida")
    .nullable(),
  nota: z.string().trim().max(500, "Nota demasiado larga"),
  ausentes: z.array(z.string().uuid()),
});

export type PlanificacionDiaValues = z.infer<typeof planificacionDiaSchema>;
