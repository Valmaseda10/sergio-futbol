// Espejo local (IndexedDB via Dexie) del esquema de Supabase, para lectura y
// escritura sin conexión. Se mantiene sincronizado por src/lib/db/sync.ts.
//
// Tablas deliberadamente NO incluidas (se quedan online-only):
// - usuarios / solicitudes_acceso: la gestión de usuarios requiere la
//   service_role key, que nunca debe llegar al cliente.

import Dexie, { type Table } from "dexie";
import type {
  Database,
  TipoEventoPartido,
} from "@/lib/types/database.types";

type Tables = Database["public"]["Tables"];

export type LocalJugador = Tables["jugadores"]["Row"];
export type LocalEntrenamiento = Tables["entrenamientos"]["Row"];
export type LocalAsistencia = Tables["asistencias_entrenamiento"]["Row"];
export type LocalEstado = Tables["estados"]["Row"];
export type LocalEjercicio = Tables["ejercicios"]["Row"];
export type LocalPartido = Tables["partidos"]["Row"];
export type LocalConvocatoria = Tables["convocatorias"]["Row"];
export type LocalAlineacion = Tables["alineaciones"]["Row"];
export type LocalAlineacionFinal = Tables["alineaciones_finales"]["Row"];
export type LocalEventoPartido = Tables["eventos_partido"]["Row"];
export type LocalValoracionPartido = Tables["valoraciones_partido"]["Row"];
export type LocalValoracionJugador = Tables["valoraciones_jugador"]["Row"];
export type LocalVideo = Tables["videos"]["Row"];
export type LocalLesion = Tables["lesiones"]["Row"];
export type LocalLesionSesion = Tables["lesion_sesiones_readaptacion"]["Row"];
export type LocalRivalScouting = Tables["rivales_scouting"]["Row"];
export type LocalRivalJugadorDestacado =
  Tables["rivales_jugadores_destacados"]["Row"];
export type LocalRivalPlantillaJugador = Tables["rivales_plantilla"]["Row"];
export type LocalRivalAlineacion = Tables["rivales_alineacion"]["Row"];
export type LocalRivalGolIntervalo = Tables["rivales_goles_intervalo"]["Row"];
export type LocalRivalDocumento = Tables["rivales_documentos"]["Row"];
export type LocalHorarioEntrenamiento = Tables["horario_entrenamiento"]["Row"];
export type LocalRecordatorio = Tables["recordatorios"]["Row"];
export type LocalNota = Tables["notas"]["Row"];
export type LocalPlanificacionDia = Tables["planificacion_dias"]["Row"];
export type LocalPlanificacionAusencia =
  Tables["planificacion_ausencias"]["Row"];
export type LocalMulta = Tables["multas"]["Row"];
export type LocalNorma = Tables["normas"]["Row"];
export type LocalTareaGuardada = Tables["tareas_guardadas"]["Row"];
export type LocalJugadaAbp = Tables["jugadas_abp"]["Row"];
export type LocalHojaPartido = Tables["hojas_partido"]["Row"];
export type LocalPresentacionPartido = Tables["presentaciones_partido"]["Row"];
export type LocalLigaPartido = Tables["liga_partidos"]["Row"];
export type LocalLigaEvento = Tables["liga_eventos"]["Row"];
export type LocalCompeticionViernes = Tables["competicion_viernes"]["Row"];
export type LocalCampograma = Tables["campogramas"]["Row"];
export type LocalCampogramaJugador = Tables["campograma_jugadores"]["Row"];
export type LocalCampogramaRival = Tables["campograma_rivales"]["Row"];
export type LocalVideoSesion = Tables["videos_sesiones"]["Row"];
export type LocalVideoSesionClip = Tables["videos_sesion_clips"]["Row"];
export type LocalEtiqueta = Tables["etiquetas"]["Row"];
export type LocalEtiquetaPartido = Tables["etiquetas_partido"]["Row"];

export const SYNCED_TABLES = [
  "jugadores",
  "entrenamientos",
  "asistencias_entrenamiento",
  "estados",
  "ejercicios",
  "partidos",
  "convocatorias",
  "alineaciones",
  "alineaciones_finales",
  "eventos_partido",
  "valoraciones_partido",
  "valoraciones_jugador",
  "videos",
  "lesiones",
  "lesion_sesiones_readaptacion",
  "rivales_scouting",
  "rivales_jugadores_destacados",
  "rivales_plantilla",
  "rivales_alineacion",
  "rivales_goles_intervalo",
  "rivales_documentos",
  "horario_entrenamiento",
  "recordatorios",
  "notas",
  "planificacion_dias",
  "planificacion_ausencias",
  "multas",
  "normas",
  "tareas_guardadas",
  "jugadas_abp",
  "hojas_partido",
  "presentaciones_partido",
  "liga_partidos",
  "liga_eventos",
  "competicion_viernes",
  "campogramas",
  "campograma_jugadores",
  "campograma_rivales",
  "videos_sesiones",
  "videos_sesion_clips",
  "etiquetas",
  "etiquetas_partido",
] as const;

export type SyncedTable = (typeof SYNCED_TABLES)[number];

export type OutboxOp = "insert" | "update" | "delete";

// Tablas de unión con restricción unique(col1,col2) además de su id sintético:
// si dos dispositivos crean la misma pareja con ids distintos, un insert
// normal violaría esa constraint. Se envían como upsert sobre esa clave.
export const CONFLICT_TARGETS: Partial<Record<SyncedTable, string>> = {
  asistencias_entrenamiento: "entrenamiento_id,jugador_id",
  convocatorias: "partido_id,jugador_id",
  alineaciones: "partido_id,jugador_id",
  alineaciones_finales: "partido_id,jugador_id",
  campograma_jugadores: "campograma_id,jugador_id",
  videos_sesion_clips: "sesion_id,video_id",
  rivales_goles_intervalo: "rival_id,intervalo",
  hojas_partido: "partido_id",
  presentaciones_partido: "partido_id",
  competicion_viernes: "fecha,ronda,jugador_id,tipo",
  planificacion_dias: "fecha",
};

export interface OutboxEntry {
  id?: number;
  table: SyncedTable;
  op: OutboxOp;
  recordId: string;
  payload?: Record<string, unknown>;
  createdAt: number;
}

export interface MetaEntry {
  key: string;
  value: string;
}

class LocalDb extends Dexie {
  jugadores!: Table<LocalJugador, string>;
  entrenamientos!: Table<LocalEntrenamiento, string>;
  asistencias_entrenamiento!: Table<LocalAsistencia, string>;
  estados!: Table<LocalEstado, string>;
  ejercicios!: Table<LocalEjercicio, string>;
  partidos!: Table<LocalPartido, string>;
  convocatorias!: Table<LocalConvocatoria, string>;
  alineaciones!: Table<LocalAlineacion, string>;
  alineaciones_finales!: Table<LocalAlineacionFinal, string>;
  eventos_partido!: Table<LocalEventoPartido, string>;
  valoraciones_partido!: Table<LocalValoracionPartido, string>;
  valoraciones_jugador!: Table<LocalValoracionJugador, string>;
  videos!: Table<LocalVideo, string>;
  lesiones!: Table<LocalLesion, string>;
  lesion_sesiones_readaptacion!: Table<LocalLesionSesion, string>;
  rivales_scouting!: Table<LocalRivalScouting, string>;
  rivales_jugadores_destacados!: Table<LocalRivalJugadorDestacado, string>;
  rivales_plantilla!: Table<LocalRivalPlantillaJugador, string>;
  rivales_alineacion!: Table<LocalRivalAlineacion, string>;
  rivales_goles_intervalo!: Table<LocalRivalGolIntervalo, string>;
  rivales_documentos!: Table<LocalRivalDocumento, string>;
  horario_entrenamiento!: Table<LocalHorarioEntrenamiento, string>;
  recordatorios!: Table<LocalRecordatorio, string>;
  notas!: Table<LocalNota, string>;
  planificacion_dias!: Table<LocalPlanificacionDia, string>;
  planificacion_ausencias!: Table<LocalPlanificacionAusencia, string>;
  multas!: Table<LocalMulta, string>;
  normas!: Table<LocalNorma, string>;
  tareas_guardadas!: Table<LocalTareaGuardada, string>;
  jugadas_abp!: Table<LocalJugadaAbp, string>;
  hojas_partido!: Table<LocalHojaPartido, string>;
  presentaciones_partido!: Table<LocalPresentacionPartido, string>;
  liga_partidos!: Table<LocalLigaPartido, string>;
  liga_eventos!: Table<LocalLigaEvento, string>;
  competicion_viernes!: Table<LocalCompeticionViernes, string>;
  campogramas!: Table<LocalCampograma, string>;
  campograma_jugadores!: Table<LocalCampogramaJugador, string>;
  campograma_rivales!: Table<LocalCampogramaRival, string>;
  videos_sesiones!: Table<LocalVideoSesion, string>;
  videos_sesion_clips!: Table<LocalVideoSesionClip, string>;
  etiquetas!: Table<LocalEtiqueta, string>;
  etiquetas_partido!: Table<LocalEtiquetaPartido, string>;
  outbox!: Table<OutboxEntry, number>;
  meta!: Table<MetaEntry, string>;

  constructor() {
    super("infantil-b-db");

    this.version(1).stores({
      jugadores: "id, dorsal, apellidos, activo",
      entrenamientos: "id, fecha",
      asistencias_entrenamiento: "id, entrenamiento_id, jugador_id",
      estados: "id, tipo, activo",
      partidos: "id, fecha",
      convocatorias: "id, partido_id, jugador_id",
      alineaciones: "id, partido_id, jugador_id",
      eventos_partido: "id, partido_id, jugador_id, tipo",
      valoraciones_partido: "id, partido_id",
      valoraciones_jugador: "id, jugador_id, fecha",
      outbox: "++id, table, createdAt",
      meta: "key",
    });

    this.version(2).stores({
      videos: "id, tipo, partido_id, fecha",
    });

    this.version(3).stores({
      lesiones: "id, jugador_id, fecha_inicio",
      lesion_sesiones_readaptacion: "id, lesion_id, fecha",
      rivales_scouting: "id, nombre",
      rivales_jugadores_destacados: "id, rival_id, categoria",
    });

    this.version(4).stores({
      goles_partido: "id, partido_id, a_favor, tipo_gol",
    });

    // goles_partido se unifica dentro de eventos_partido (a_favor, tipo_gol,
    // pos_x, pos_y ahora viven ahí); se elimina la tabla independiente.
    this.version(5).stores({
      goles_partido: null,
    });

    this.version(6).stores({
      horario_entrenamiento: "id, dia_semana",
    });

    this.version(7).stores({
      recordatorios: "id, completado, created_at",
    });

    this.version(8).stores({
      campogramas: "id, nombre",
      campograma_jugadores: "id, campograma_id, jugador_id",
      videos_sesiones: "id, titulo",
      videos_sesion_clips: "id, sesion_id, video_id, orden",
    });

    this.version(9).stores({
      alineaciones_finales: "id, partido_id, jugador_id",
    });

    this.version(10).stores({
      ejercicios: "id, nombre",
    });

    this.version(11).stores({
      campograma_rivales: "id, campograma_id",
    });

    this.version(12).stores({
      etiquetas: "id, activo",
      etiquetas_partido: "id, partido_id, etiqueta_id, jugador_id",
    });

    this.version(13).stores({
      rivales_plantilla: "id, rival_id",
    });

    this.version(14).stores({
      rivales_alineacion: "id, rival_id",
    });

    this.version(15).stores({
      notas: "id, created_at",
    });

    this.version(16).stores({
      rivales_goles_intervalo: "id, rival_id",
    });

    this.version(17).stores({
      multas: "id, jugador_id, resuelta, fecha",
    });

    this.version(18).stores({
      rivales_documentos: "id, rival_id",
    });

    this.version(19).stores({
      normas: "id, categoria, orden",
    });

    this.version(20).stores({
      tareas_guardadas: "id, nombre",
    });

    this.version(21).stores({
      jugadas_abp: "id, orden",
      hojas_partido: "id, partido_id",
    });

    this.version(22).stores({
      presentaciones_partido: "id, partido_id",
    });

    this.version(23).stores({
      liga_partidos: "id, jornada",
    });

    this.version(24).stores({
      competicion_viernes: "id, fecha",
    });

    this.version(25).stores({
      liga_eventos: "id, acta, equipo",
    });

    this.version(26).stores({
      planificacion_dias: "id, fecha",
    });

    this.version(27).stores({
      planificacion_ausencias: "id, jugador_id, fecha_inicio",
    });
  }
}

export const localDb = new LocalDb();

export function isTipoEventoPartido(v: string): v is TipoEventoPartido {
  return ["gol", "asistencia", "tarjeta_amarilla", "tarjeta_roja"].includes(v);
}
