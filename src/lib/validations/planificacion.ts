import { z } from "zod";

export const planificacionDiaSchema = z.object({
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida"),
  entrena: z.boolean(),
  hora: z
    .string()
    .regex(/^\d{2}:\d{2}(:\d{2})?$/, "Hora no válida")
    .nullable(),
  nota: z.string().trim().max(500, "Nota demasiado larga"),
});

export type PlanificacionDiaValues = z.infer<typeof planificacionDiaSchema>;

const fechaISO = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida");

export const ausenciasDiaSchema = z.object({
  fecha: fechaISO,
  ausencias: z.array(
    z.object({ jugador_id: z.string().uuid(), hasta: fechaISO }),
  ),
});

export type AusenciasDiaValues = z.infer<typeof ausenciasDiaSchema>;
