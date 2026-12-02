"use client";

// Recordatorios del dashboard de Inicio: mismo patrón local-first (Dexie +
// outbox) que el resto de la app.

import {
  localDb,
  type LocalRecordatorio,
  type LocalNota,
  type LocalPlanificacionDia,
  type LocalPlanificacionAusencia,
  type LocalMulta,
  type LocalNorma,
} from "@/lib/db/local-db";
import { queueMutation } from "@/lib/db/sync";
import {
  recordatorioSchema,
  type RecordatorioFormValues,
} from "@/lib/validations/recordatorio";
import { notaSchema, type NotaFormValues } from "@/lib/validations/nota";
import {
  ausenciasDiaSchema,
  planificacionDiaSchema,
  type AusenciasDiaValues,
  type PlanificacionDiaValues,
} from "@/lib/validations/planificacion";
import {
  multaSchema,
  normaSchema,
  type MultaFormValues,
  type NormaFormValues,
} from "@/lib/validations/norma";

type ActionResult = { error: string } | { success: true; id: string };
type SimpleResult = { error: string } | { success: true };

export async function crearRecordatorioLocal(
  values: RecordatorioFormValues,
): Promise<ActionResult> {
  const parsed = recordatorioSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  }

  const id = crypto.randomUUID();
  const row: LocalRecordatorio = {
    id,
    texto: parsed.data.texto,
    completado: false,
    created_at: new Date().toISOString(),
  };

  await localDb.recordatorios.put(row);
  await queueMutation("recordatorios", "insert", id, row);

  return { success: true, id };
}

export async function toggleCompletadoRecordatorioLocal(
  id: string,
  completado: boolean,
): Promise<SimpleResult> {
  await localDb.recordatorios.update(id, { completado });
  await queueMutation("recordatorios", "update", id, { completado });
  return { success: true };
}

export async function eliminarRecordatorioLocal(
  id: string,
): Promise<SimpleResult> {
  await localDb.recordatorios.delete(id);
  await queueMutation("recordatorios", "delete", id);
  return { success: true };
}

export async function crearNotaLocal(
  values: NotaFormValues,
): Promise<ActionResult> {
  const parsed = notaSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  }

  const id = crypto.randomUUID();
  const row: LocalNota = {
    id,
    texto: parsed.data.texto,
    created_at: new Date().toISOString(),
  };

  await localDb.notas.put(row);
  await queueMutation("notas", "insert", id, row);

  return { success: true, id };
}

export async function eliminarNotaLocal(id: string): Promise<SimpleResult> {
  await localDb.notas.delete(id);
  await queueMutation("notas", "delete", id);
  return { success: true };
}

export async function crearMultaLocal(
  values: MultaFormValues,
): Promise<ActionResult> {
  const parsed = multaSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  }

  const id = crypto.randomUUID();
  const row: LocalMulta = {
    id,
    jugador_id: parsed.data.jugador_id,
    categoria: parsed.data.categoria,
    norma: parsed.data.norma,
    puntos: parsed.data.puntos,
    fecha: new Date().toISOString().slice(0, 10),
    resuelta: false,
    notas: parsed.data.notas || null,
    created_at: new Date().toISOString(),
  };

  await localDb.multas.put(row);
  await queueMutation("multas", "insert", id, row);

  return { success: true, id };
}

export async function crearNormaLocal(
  values: NormaFormValues,
): Promise<ActionResult> {
  const parsed = normaSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  }

  const existentes = await localDb.normas.toArray();
  const id = crypto.randomUUID();
  const row: LocalNorma = {
    id,
    categoria: parsed.data.categoria,
    texto: parsed.data.texto,
    puntos: parsed.data.puntos,
    orden: Math.max(0, ...existentes.map((n) => n.orden)) + 1,
    created_at: new Date().toISOString(),
  };

  await localDb.normas.put(row);
  await queueMutation("normas", "insert", id, row);

  return { success: true, id };
}

export async function actualizarNormaLocal(
  id: string,
  values: NormaFormValues,
): Promise<SimpleResult> {
  const parsed = normaSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  }

  const patch = {
    categoria: parsed.data.categoria,
    texto: parsed.data.texto,
    puntos: parsed.data.puntos,
  };
  await localDb.normas.update(id, patch);
  await queueMutation("normas", "update", id, patch);

  return { success: true };
}

export async function eliminarNormaLocal(id: string): Promise<SimpleResult> {
  await localDb.normas.delete(id);
  await queueMutation("normas", "delete", id);
  return { success: true };
}

export async function eliminarMultaLocal(id: string): Promise<SimpleResult> {
  await localDb.multas.delete(id);
  await queueMutation("multas", "delete", id);
  return { success: true };
}

/** Marca como resueltas todas las multas pendientes de un jugador (castigo cumplido). */
export async function resolverMultasJugadorLocal(
  jugadorId: string,
): Promise<SimpleResult> {
  const pendientes = await localDb.multas
    .where("jugador_id")
    .equals(jugadorId)
    .filter((m) => !m.resuelta)
    .toArray();

  for (const m of pendientes) {
    await localDb.multas.update(m.id, { resuelta: true });
    await queueMutation("multas", "update", m.id, { resuelta: true });
  }

  return { success: true };
}

/** Resetea a 0 los puntos pendientes de todos los jugadores (reinicio mensual). */
export async function resolverTodasLasMultasLocal(): Promise<SimpleResult> {
  const pendientes = await localDb.multas.filter((m) => !m.resuelta).toArray();

  for (const m of pendientes) {
    await localDb.multas.update(m.id, { resuelta: true });
    await queueMutation("multas", "update", m.id, { resuelta: true });
  }

  return { success: true };
}

/**
 * Guarda la planificación de un día del calendario de Inicio (una fila por
 * fecha). Si el día se queda sin nada marcado y ya existía, se borra la fila.
 */
export async function guardarPlanificacionDiaLocal(
  values: PlanificacionDiaValues,
): Promise<SimpleResult> {
  const parsed = planificacionDiaSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  }
  const { fecha, entrena, hora, nota } = parsed.data;

  const existente = await localDb.planificacion_dias
    .where("fecha")
    .equals(fecha)
    .first();
  const vacio = !entrena && !hora && !nota;

  if (existente) {
    if (vacio) {
      await localDb.planificacion_dias.delete(existente.id);
      await queueMutation("planificacion_dias", "delete", existente.id);
      return { success: true };
    }
    const patch = { entrena, hora: hora || null, nota: nota || null };
    await localDb.planificacion_dias.update(existente.id, patch);
    await queueMutation("planificacion_dias", "update", existente.id, patch);
    return { success: true };
  }

  if (vacio) return { success: true };

  const id = crypto.randomUUID();
  const row: LocalPlanificacionDia = {
    id,
    fecha,
    entrena,
    hora: hora || null,
    nota: nota || null,
    created_at: new Date().toISOString(),
  };
  await localDb.planificacion_dias.put(row);
  await queueMutation("planificacion_dias", "insert", id, row);
  return { success: true };
}

function diaAnterior(fechaISO: string) {
  const d = new Date(`${fechaISO}T00:00:00`);
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Deja las ausencias que cubren `fecha` tal como se han marcado en el editor
 * del día: cada jugador marcado queda ausente desde ese día hasta `hasta`; el
 * que se desmarca deja de faltar desde ese día (si su ausencia venía de antes,
 * se acorta hasta el día anterior; si empezaba hoy, se borra).
 */
export async function guardarAusenciasDiaLocal(
  values: AusenciasDiaValues,
): Promise<SimpleResult> {
  const parsed = ausenciasDiaSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  }
  const { fecha, ausencias } = parsed.data;

  const cubren = await localDb.planificacion_ausencias
    .filter((a) => a.fecha_inicio <= fecha && a.fecha_fin >= fecha)
    .toArray();
  const jugadores = new Set([
    ...cubren.map((a) => a.jugador_id),
    ...ausencias.map((a) => a.jugador_id),
  ]);

  for (const jugadorId of jugadores) {
    const actuales = cubren
      .filter((a) => a.jugador_id === jugadorId)
      .sort((a, b) => a.fecha_inicio.localeCompare(b.fecha_inicio));
    const deseada = ausencias.find((a) => a.jugador_id === jugadorId);

    if (!deseada) {
      for (const a of actuales) {
        if (a.fecha_inicio >= fecha) {
          await localDb.planificacion_ausencias.delete(a.id);
          await queueMutation("planificacion_ausencias", "delete", a.id);
        } else {
          const patch = { fecha_fin: diaAnterior(fecha) };
          await localDb.planificacion_ausencias.update(a.id, patch);
          await queueMutation("planificacion_ausencias", "update", a.id, patch);
        }
      }
      continue;
    }

    const hasta = deseada.hasta < fecha ? fecha : deseada.hasta;
    const [principal, ...sobrantes] = actuales;
    if (!principal) {
      const id = crypto.randomUUID();
      const row: LocalPlanificacionAusencia = {
        id,
        jugador_id: jugadorId,
        fecha_inicio: fecha,
        fecha_fin: hasta,
        created_at: new Date().toISOString(),
      };
      await localDb.planificacion_ausencias.put(row);
      await queueMutation("planificacion_ausencias", "insert", id, row);
      continue;
    }
    // Varias ausencias solapadas del mismo jugador se funden en la más antigua.
    for (const a of sobrantes) {
      await localDb.planificacion_ausencias.delete(a.id);
      await queueMutation("planificacion_ausencias", "delete", a.id);
    }
    if (principal.fecha_fin !== hasta) {
      const patch = { fecha_fin: hasta };
      await localDb.planificacion_ausencias.update(principal.id, patch);
      await queueMutation("planificacion_ausencias", "update", principal.id, patch);
    }
  }

  return { success: true };
}
