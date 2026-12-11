// Reemplaza a actions.ts (Server Actions): todo el módulo de Partidos
// (partido, convocatoria, alineación, eventos, valoración) escribiendo
// primero en Dexie y encolando la mutación para Supabase.

import {
  localDb,
  type LocalAlineacion,
  type LocalAlineacionFinal,
  type LocalConvocatoria,
  type LocalEtiquetaPartido,
  type LocalEventoPartido,
  type LocalJugador,
  type LocalPartido,
  type LocalValoracionPartido,
} from "@/lib/db/local-db";
import { queueMutation } from "@/lib/db/sync";
import { createClient } from "@/lib/supabase/client";
import { subirArchivoPrivado, extensionDeArchivo } from "@/lib/storage";
import {
  partidoSchema,
  toPartidoInsert,
  type PartidoFormValues,
} from "@/lib/validations/partido";
import type {
  TipoAbp,
  TipoEventoPartido,
  TipoGol,
  JuegoAsociativoTipo,
  SuperficieGol,
} from "@/lib/types/database.types";

type ActionResult = { error: string } | { success: true; id: string };
type SimpleResult = { error: string } | { success: true };

async function subirFotoRival(partidoId: string, foto: File): Promise<void> {
  const path = `partidos/${partidoId}.${extensionDeArchivo(foto)}`;
  await subirArchivoPrivado(path, foto);

  const supabase = createClient();
  await supabase
    .from("partidos")
    .update({ foto_rival_url: path })
    .eq("id", partidoId);
  await localDb.partidos.update(partidoId, { foto_rival_url: path });
}

export async function crearPartidoLocal(
  values: PartidoFormValues,
  fotoRival?: File | null,
): Promise<ActionResult> {
  const parsed = partidoSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  }

  const id = crypto.randomUUID();
  const row: LocalPartido = {
    id,
    ...toPartidoInsert(parsed.data),
    foto_rival_url: null,
    capitan_id: null,
    created_at: new Date().toISOString(),
  };

  await localDb.partidos.put(row);
  await queueMutation("partidos", "insert", id, row);

  if (fotoRival && fotoRival.size > 0) {
    try {
      await subirFotoRival(id, fotoRival);
    } catch (e) {
      return {
        error:
          e instanceof Error
            ? e.message
            : "Partido creado, pero la foto no se pudo subir",
      };
    }
  }

  return { success: true, id };
}

export async function actualizarPartidoLocal(
  id: string,
  values: PartidoFormValues,
  fotoRival?: File | null,
): Promise<ActionResult> {
  const parsed = partidoSchema.safeParse(values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos no válidos" };
  }

  const patch = toPartidoInsert(parsed.data);
  await localDb.partidos.update(id, patch);
  await queueMutation("partidos", "update", id, patch);

  if (fotoRival && fotoRival.size > 0) {
    try {
      await subirFotoRival(id, fotoRival);
    } catch (e) {
      return {
        error:
          e instanceof Error
            ? e.message
            : "Partido actualizado, pero la foto no se pudo subir",
      };
    }
  }

  return { success: true, id };
}

export async function eliminarPartidoLocal(id: string): Promise<SimpleResult> {
  const [convocatorias, alineaciones, alineacionesFinales, eventos, valoraciones] =
    await Promise.all([
      localDb.convocatorias.where("partido_id").equals(id).toArray(),
      localDb.alineaciones.where("partido_id").equals(id).toArray(),
      localDb.alineaciones_finales.where("partido_id").equals(id).toArray(),
      localDb.eventos_partido.where("partido_id").equals(id).toArray(),
      localDb.valoraciones_partido.where("partido_id").equals(id).toArray(),
    ]);

  await localDb.transaction(
    "rw",
    [
      localDb.partidos,
      localDb.convocatorias,
      localDb.alineaciones,
      localDb.alineaciones_finales,
      localDb.eventos_partido,
      localDb.valoraciones_partido,
    ],
    async () => {
      await localDb.partidos.delete(id);
      await localDb.convocatorias.bulkDelete(convocatorias.map((c) => c.id));
      await localDb.alineaciones.bulkDelete(alineaciones.map((a) => a.id));
      await localDb.alineaciones_finales.bulkDelete(
        alineacionesFinales.map((a) => a.id),
      );
      await localDb.eventos_partido.bulkDelete(eventos.map((e) => e.id));
      await localDb.valoraciones_partido.bulkDelete(
        valoraciones.map((v) => v.id),
      );
    },
  );

  // El resto de tablas relacionadas, ya sincronizadas, se borran en
  // cascada en Supabase con el borrado del partido. Pero si el partido se
  // borra antes de que su propio insert haya llegado a sincronizarse, esa
  // cascada nunca entra en juego: sin este paso, los inserts pendientes de
  // estas filas se quedarían encolados para siempre intentando referenciar
  // un partido que no existe en ningún sitio.
  for (const c of convocatorias) {
    await queueMutation("convocatorias", "delete", c.id);
  }
  for (const a of alineaciones) {
    await queueMutation("alineaciones", "delete", a.id);
  }
  for (const a of alineacionesFinales) {
    await queueMutation("alineaciones_finales", "delete", a.id);
  }
  for (const e of eventos) {
    await queueMutation("eventos_partido", "delete", e.id);
  }
  for (const v of valoraciones) {
    await queueMutation("valoraciones_partido", "delete", v.id);
  }
  await queueMutation("partidos", "delete", id);

  return { success: true };
}

/** Capitán del partido (uno solo); `null` lo quita. */
export async function marcarCapitanPartidoLocal(
  partidoId: string,
  jugadorId: string | null,
): Promise<SimpleResult> {
  await localDb.partidos.update(partidoId, { capitan_id: jugadorId });
  await queueMutation("partidos", "update", partidoId, { capitan_id: jugadorId });
  return { success: true };
}

export async function toggleConvocadoLocal(
  partidoId: string,
  jugadorId: string,
  convocado: boolean,
): Promise<SimpleResult> {
  const existente = await localDb.convocatorias
    .where("partido_id")
    .equals(partidoId)
    .filter((c) => c.jugador_id === jugadorId)
    .first();

  if (!convocado) {
    if (existente) {
      await localDb.convocatorias.delete(existente.id);
      await queueMutation("convocatorias", "delete", existente.id);
    }
    // Quien deja de estar convocado ya no puede ser el capitán del partido.
    const partido = await localDb.partidos.get(partidoId);
    if (partido?.capitan_id === jugadorId) await marcarCapitanPartidoLocal(partidoId, null);
    return { success: true };
  }

  if (existente) {
    await localDb.convocatorias.update(existente.id, { convocado: true });
    await queueMutation("convocatorias", "update", existente.id, {
      convocado: true,
    });
    return { success: true };
  }

  const id = crypto.randomUUID();
  const row: LocalConvocatoria = {
    id,
    partido_id: partidoId,
    jugador_id: jugadorId,
    convocado: true,
    motivo_no_convocado: null,
  };
  await localDb.convocatorias.put(row);
  await queueMutation("convocatorias", "insert", id, row);

  return { success: true };
}

/**
 * Añade a la convocatoria a un jugador que no está en la plantilla (un invitado
 * de otro equipo, por ejemplo) escribiendo solo su nombre. Se guarda como
 * jugador inactivo —no sale en Plantilla, entrenamientos ni estadísticas— y se
 * convoca en este partido, de modo que aparece como uno más en alineación,
 * cambios y eventos. Si ya existe alguien con ese nombre, se reutiliza.
 */
export async function convocarJugadorInvitadoLocal(
  partidoId: string,
  nombreEscrito: string,
): Promise<SimpleResult> {
  const nombre = nombreEscrito.trim().replace(/\s+/g, " ");
  if (!nombre) return { error: "Escribe el nombre del jugador" };
  if (nombre.length > 60) return { error: "El nombre es demasiado largo" };

  const clave = (j: { nombre: string; apellidos: string }) =>
    `${j.nombre} ${j.apellidos}`.trim().replace(/\s+/g, " ").toLowerCase();

  const todos = await localDb.jugadores.toArray();
  const existente = todos.find((j) => clave(j) === nombre.toLowerCase());

  let jugadorId: string;
  if (existente) {
    jugadorId = existente.id;
  } else {
    jugadorId = crypto.randomUUID();
    const ahora = new Date().toISOString();
    const row: LocalJugador = {
      id: jugadorId,
      nombre,
      apellidos: "",
      alias: null,
      dorsal: null,
      posicion: null,
      pierna_dominante: null,
      fecha_nacimiento: null,
      foto_url: null,
      equipo_anterior: null,
      contacto_padre_nombre: null,
      contacto_padre_telefono: null,
      contacto_madre_nombre: null,
      contacto_madre_telefono: null,
      contacto_email: null,
      notas_medicas: null,
      fecha_alta: ahora.slice(0, 10),
      activo: false,
      es_capitan: false,
      created_at: ahora,
      updated_at: ahora,
    };
    await localDb.jugadores.put(row);
    await queueMutation("jugadores", "insert", jugadorId, row);
  }

  return toggleConvocadoLocal(partidoId, jugadorId, true);
}

export async function guardarAlineacionLocal(
  partidoId: string,
  titulares: {
    jugadorId: string | null;
    nombreLibre?: string | null;
    posicion: string;
    posX?: number;
    posY?: number;
  }[],
  suplentesIds: string[],
): Promise<SimpleResult> {
  const titularesReales = titulares.filter(
    (t): t is typeof t & { jugadorId: string } => t.jugadorId != null,
  );
  // Jugadores "solo por hoy" (invitados/de prueba, sin fila real en
  // `jugadores`): no tienen una clave estable como los reales, así que en
  // vez de comparar fila a fila con lo existente se reemplaza el conjunto
  // entero cada vez — mismo patrón que campograma_rivales.
  const titularesLibres = titulares.filter((t) => t.jugadorId == null);

  const existentes = await localDb.alineaciones
    .where("partido_id")
    .equals(partidoId)
    .toArray();
  const existentesReales = existentes.filter(
    (a): a is typeof a & { jugador_id: string } => a.jugador_id != null,
  );
  const existentesLibres = existentes.filter((a) => a.jugador_id == null);
  const existentesPorJugador = new Map(
    existentesReales.map((a) => [a.jugador_id, a]),
  );

  const deseados = new Map<
    string,
    { titular: boolean; posicion: string | null; posX: number | null; posY: number | null }
  >();
  for (const t of titularesReales) {
    deseados.set(t.jugadorId, {
      titular: true,
      posicion: t.posicion,
      posX: t.posX ?? null,
      posY: t.posY ?? null,
    });
  }
  for (const jugadorId of suplentesIds) {
    deseados.set(jugadorId, {
      titular: false,
      posicion: null,
      posX: null,
      posY: null,
    });
  }

  const aBorrar = existentesReales.filter((a) => !deseados.has(a.jugador_id));

  await localDb.alineaciones.bulkDelete(aBorrar.map((a) => a.id));
  for (const a of aBorrar) {
    await queueMutation("alineaciones", "delete", a.id);
  }

  for (const [jugadorId, datos] of deseados) {
    const existente = existentesPorJugador.get(jugadorId);
    if (existente) {
      const patch = {
        titular: datos.titular,
        posicion_jugada: datos.posicion,
        pos_x: datos.posX,
        pos_y: datos.posY,
      };
      await localDb.alineaciones.update(existente.id, patch);
      await queueMutation("alineaciones", "update", existente.id, patch);
    } else {
      const id = crypto.randomUUID();
      const row: LocalAlineacion = {
        id,
        partido_id: partidoId,
        jugador_id: jugadorId,
        nombre_libre: null,
        titular: datos.titular,
        posicion_jugada: datos.posicion,
        minuto_entra: null,
        minuto_sale: null,
        pos_x: datos.posX,
        pos_y: datos.posY,
      };
      await localDb.alineaciones.put(row);
      await queueMutation("alineaciones", "insert", id, row);
    }
  }

  await localDb.alineaciones.bulkDelete(existentesLibres.map((a) => a.id));
  for (const a of existentesLibres) {
    await queueMutation("alineaciones", "delete", a.id);
  }
  for (const t of titularesLibres) {
    const id = crypto.randomUUID();
    const row: LocalAlineacion = {
      id,
      partido_id: partidoId,
      jugador_id: null,
      nombre_libre: t.nombreLibre ?? null,
      titular: true,
      posicion_jugada: t.posicion,
      minuto_entra: null,
      minuto_sale: null,
      pos_x: t.posX ?? null,
      pos_y: t.posY ?? null,
    };
    await localDb.alineaciones.put(row);
    await queueMutation("alineaciones", "insert", id, row);
  }

  return { success: true };
}

/** Igual que guardarAlineacionLocal, pero para el once que termina el
 * partido: se guarda en su propia tabla, independiente de la inicial, para
 * poder editarla a mano sin depender de los eventos de cambio. */
export async function guardarAlineacionFinalLocal(
  partidoId: string,
  titulares: {
    jugadorId: string | null;
    nombreLibre?: string | null;
    posicion: string;
    posX?: number;
    posY?: number;
  }[],
  suplentesIds: string[],
): Promise<SimpleResult> {
  const titularesReales = titulares.filter(
    (t): t is typeof t & { jugadorId: string } => t.jugadorId != null,
  );
  const titularesLibres = titulares.filter((t) => t.jugadorId == null);

  const existentes = await localDb.alineaciones_finales
    .where("partido_id")
    .equals(partidoId)
    .toArray();
  const existentesReales = existentes.filter(
    (a): a is typeof a & { jugador_id: string } => a.jugador_id != null,
  );
  const existentesLibres = existentes.filter((a) => a.jugador_id == null);
  const existentesPorJugador = new Map(
    existentesReales.map((a) => [a.jugador_id, a]),
  );

  const deseados = new Map<
    string,
    { titular: boolean; posicion: string | null; posX: number | null; posY: number | null }
  >();
  for (const t of titularesReales) {
    deseados.set(t.jugadorId, {
      titular: true,
      posicion: t.posicion,
      posX: t.posX ?? null,
      posY: t.posY ?? null,
    });
  }
  for (const jugadorId of suplentesIds) {
    deseados.set(jugadorId, {
      titular: false,
      posicion: null,
      posX: null,
      posY: null,
    });
  }

  const aBorrar = existentesReales.filter((a) => !deseados.has(a.jugador_id));

  await localDb.alineaciones_finales.bulkDelete(aBorrar.map((a) => a.id));
  for (const a of aBorrar) {
    await queueMutation("alineaciones_finales", "delete", a.id);
  }

  for (const [jugadorId, datos] of deseados) {
    const existente = existentesPorJugador.get(jugadorId);
    if (existente) {
      const patch = {
        titular: datos.titular,
        posicion_jugada: datos.posicion,
        pos_x: datos.posX,
        pos_y: datos.posY,
      };
      await localDb.alineaciones_finales.update(existente.id, patch);
      await queueMutation("alineaciones_finales", "update", existente.id, patch);
    } else {
      const id = crypto.randomUUID();
      const row: LocalAlineacionFinal = {
        id,
        partido_id: partidoId,
        jugador_id: jugadorId,
        nombre_libre: null,
        titular: datos.titular,
        posicion_jugada: datos.posicion,
        pos_x: datos.posX,
        pos_y: datos.posY,
      };
      await localDb.alineaciones_finales.put(row);
      await queueMutation("alineaciones_finales", "insert", id, row);
    }
  }

  await localDb.alineaciones_finales.bulkDelete(existentesLibres.map((a) => a.id));
  for (const a of existentesLibres) {
    await queueMutation("alineaciones_finales", "delete", a.id);
  }
  for (const t of titularesLibres) {
    const id = crypto.randomUUID();
    const row: LocalAlineacionFinal = {
      id,
      partido_id: partidoId,
      jugador_id: null,
      nombre_libre: t.nombreLibre ?? null,
      titular: true,
      posicion_jugada: t.posicion,
      pos_x: t.posX ?? null,
      pos_y: t.posY ?? null,
    };
    await localDb.alineaciones_finales.put(row);
    await queueMutation("alineaciones_finales", "insert", id, row);
  }

  return { success: true };
}

// Recuenta los goles (gol a favor/en contra + autogol, que siempre es en
// contra) de un partido y actualiza resultado_favor/resultado_contra para
// que reflejen siempre lo que hay tagueado en Eventos, sin tener que
// mantenerlo a mano por separado. Se llama solo tras crear o borrar un
// evento de gol en ESTE partido, así que ya se sabe que usa el sistema de
// eventos detallados — incluido el caso de borrar el último gol, que debe
// dejar el marcador en 0-0 en vez de quedarse con el valor anterior.
async function recalcularResultadoLocal(partidoId: string): Promise<void> {
  const eventosGol = await localDb.eventos_partido
    .where("partido_id")
    .equals(partidoId)
    .filter((e) => e.tipo === "gol" || e.tipo === "autogol")
    .toArray();

  const favor = eventosGol.filter((e) => e.a_favor).length;
  const contra = eventosGol.filter((e) => !e.a_favor).length;

  const patch = { resultado_favor: favor, resultado_contra: contra };
  await localDb.partidos.update(partidoId, patch);
  await queueMutation("partidos", "update", partidoId, patch);
}

type EventoResult = { error: string } | { success: true; evento: LocalEventoPartido };

export async function crearEventoLocal(
  partidoId: string,
  jugadorId: string | null,
  tipo: TipoEventoPartido,
  minuto: string,
  golDetalle?: {
    aFavor?: boolean;
    tipoGol?: TipoGol | null;
    posX?: number | null;
    posY?: number | null;
    abpTipo?: TipoAbp | null;
    posXCentro?: number | null;
    posYCentro?: number | null;
    notas?: string | null;
    juegoAsociativoTipo?: JuegoAsociativoTipo | null;
    superficieGol?: SuperficieGol | null;
  },
): Promise<EventoResult> {
  const id = crypto.randomUUID();
  const row: LocalEventoPartido = {
    id,
    partido_id: partidoId,
    jugador_id: jugadorId,
    tipo,
    minuto: minuto !== "" ? Number(minuto) : null,
    a_favor: golDetalle?.aFavor ?? true,
    tipo_gol: golDetalle?.tipoGol ?? null,
    pos_x: golDetalle?.posX ?? null,
    pos_y: golDetalle?.posY ?? null,
    abp_tipo: golDetalle?.abpTipo ?? null,
    pos_x_centro: golDetalle?.posXCentro ?? null,
    pos_y_centro: golDetalle?.posYCentro ?? null,
    cambio_grupo_id: null,
    nombre_libre: null,
    notas: golDetalle?.notas ?? null,
    juego_asociativo_tipo: golDetalle?.juegoAsociativoTipo ?? null,
    superficie_gol: golDetalle?.superficieGol ?? null,
  };

  await localDb.eventos_partido.put(row);
  await queueMutation("eventos_partido", "insert", id, row);

  if (tipo === "gol" || tipo === "autogol") {
    await recalcularResultadoLocal(partidoId);
  }

  return { success: true, evento: row };
}

export async function eliminarEventoLocal(eventoId: string): Promise<SimpleResult> {
  const evento = await localDb.eventos_partido.get(eventoId);
  await localDb.eventos_partido.delete(eventoId);
  await queueMutation("eventos_partido", "delete", eventoId);

  if (evento && (evento.tipo === "gol" || evento.tipo === "autogol")) {
    await recalcularResultadoLocal(evento.partido_id);
  }

  return { success: true };
}

// Un cambio de jugador se registra como un par de eventos (sale/entra)
// enlazados por cambio_grupo_id, para poder crearlos y borrarlos juntos con
// una sola acción desde el apartado "Cambios" en vez de dar de alta cada
// evento por separado en Eventos.
//
// Tanto la salida como la entrada pueden ser un jugador real (jugadorId) o
// uno "solo por hoy" sin ficha en Plantilla (nombreLibre) — p.ej. alguien a
// prueba que llega tarde y entra directamente de cambio, sin haber estado
// en el once inicial ni en el banquillo de convocados reales.
// eventos_partido exige jugador_id real por FK, así que para estos se deja
// jugador_id a null y se guarda el nombre en su lugar.
export async function crearCambioLocal(
  partidoId: string,
  salida: { jugadorId: string } | { nombreLibre: string },
  entrada: { jugadorId: string } | { nombreLibre: string },
  minuto: string,
): Promise<SimpleResult> {
  const grupoId = crypto.randomUUID();
  const minutoNum = minuto !== "" ? Number(minuto) : null;

  function fila(
    tipo: TipoEventoPartido,
    jugadorId: string | null,
    nombreLibre: string | null,
  ): LocalEventoPartido {
    return {
      id: crypto.randomUUID(),
      partido_id: partidoId,
      jugador_id: jugadorId,
      tipo,
      minuto: minutoNum,
      a_favor: true,
      tipo_gol: null,
      pos_x: null,
      pos_y: null,
      abp_tipo: null,
      pos_x_centro: null,
      pos_y_centro: null,
      cambio_grupo_id: grupoId,
      nombre_libre: nombreLibre,
      notas: null,
      juego_asociativo_tipo: null,
      superficie_gol: null,
    };
  }

  const filaSale =
    "jugadorId" in salida
      ? fila("cambio_sale", salida.jugadorId, null)
      : fila("cambio_sale", null, salida.nombreLibre);
  const filaEntra =
    "jugadorId" in entrada
      ? fila("cambio_entra", entrada.jugadorId, null)
      : fila("cambio_entra", null, entrada.nombreLibre);

  await localDb.eventos_partido.bulkPut([filaSale, filaEntra]);
  await queueMutation("eventos_partido", "insert", filaSale.id, filaSale);
  await queueMutation("eventos_partido", "insert", filaEntra.id, filaEntra);

  return { success: true };
}

export async function eliminarCambioLocal(grupoId: string): Promise<SimpleResult> {
  // cambio_grupo_id no está indexado en Dexie (solo hace falta filtrar
  // dentro del puñado de eventos de un partido), así que se recorre en JS
  // en vez de usar .where().
  const filas = await localDb.eventos_partido
    .filter((f) => f.cambio_grupo_id === grupoId)
    .toArray();

  for (const f of filas) {
    await localDb.eventos_partido.delete(f.id);
    await queueMutation("eventos_partido", "delete", f.id);
  }

  return { success: true };
}

export async function guardarValoracionLocal(
  partidoId: string,
  valoracionGeneral: string,
  ratingEquipo: string,
): Promise<SimpleResult> {
  const existente = await localDb.valoraciones_partido
    .where("partido_id")
    .equals(partidoId)
    .first();

  const payload = {
    valoracion_general: valoracionGeneral || null,
    rating_equipo: ratingEquipo !== "" ? Number(ratingEquipo) : null,
  };

  if (existente) {
    await localDb.valoraciones_partido.update(existente.id, payload);
    await queueMutation("valoraciones_partido", "update", existente.id, payload);
    return { success: true };
  }

  const id = crypto.randomUUID();
  const row: LocalValoracionPartido = { id, partido_id: partidoId, ...payload };
  await localDb.valoraciones_partido.put(row);
  await queueMutation("valoraciones_partido", "insert", id, row);

  return { success: true };
}

// Apartado genérico de etiquetado: cada toque de una etiqueta (definida en
// Ajustes) durante un partido se guarda como una fila suelta, opcionalmente
// atribuida a un jugador, con minuto y una nota corta.
export async function crearEtiquetaPartidoLocal(datos: {
  partidoId: string;
  etiquetaId: string;
  jugadorId: string | null;
  minuto: number;
  segundo: number;
  parte: number;
  notas: string;
  posicion?: { left: number; top: number } | null;
}): Promise<SimpleResult> {
  const id = crypto.randomUUID();
  const row: LocalEtiquetaPartido = {
    id,
    partido_id: datos.partidoId,
    etiqueta_id: datos.etiquetaId,
    jugador_id: datos.jugadorId,
    minuto: datos.minuto,
    segundo: datos.segundo,
    parte: datos.parte,
    notas: datos.notas.trim() || null,
    pos_x: datos.posicion?.left ?? null,
    pos_y: datos.posicion?.top ?? null,
    created_at: new Date().toISOString(),
  };

  await localDb.etiquetas_partido.put(row);
  await queueMutation("etiquetas_partido", "insert", id, row);

  return { success: true };
}

export async function eliminarEtiquetaPartidoLocal(id: string): Promise<SimpleResult> {
  await localDb.etiquetas_partido.delete(id);
  await queueMutation("etiquetas_partido", "delete", id);
  return { success: true };
}

// Borra de golpe todo lo tagueado en un partido (partido metido por error, o
// una prueba antes de empezar de verdad). Las categorías en sí no se tocan.
export async function vaciarTagueoPartidoLocal(partidoId: string): Promise<SimpleResult> {
  const registros = await localDb.etiquetas_partido
    .where("partido_id")
    .equals(partidoId)
    .toArray();

  await localDb.etiquetas_partido.bulkDelete(registros.map((r) => r.id));
  for (const r of registros) {
    await queueMutation("etiquetas_partido", "delete", r.id);
  }

  return { success: true };
}
