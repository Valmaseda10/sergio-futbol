// Tipos escritos a mano, reflejando el esquema de supabase/migrations/0001_schema.sql.
// En cuanto el proyecto Supabase real esté enlazado, regenera este archivo con:
//   npx supabase gen types typescript --project-id <tu-project-ref> --schema public > src/lib/types/database.types.ts

export type Rol = "admin" | "staff";
export type TipoEstado = "entrenamiento" | "general";
export type PiernaDominante = "izquierda" | "derecha" | "ambidiestro";
export type Competicion = "liga" | "amistoso" | "copa";
export type FaseTemporada = "pretemporada" | "liga";
export type IntervaloGol = "0-15" | "15-30" | "30-45" | "45-60" | "60+";
export type LocalVisitante = "local" | "visitante";
export type TipoEventoPartido =
  | "gol"
  | "asistencia"
  | "tarjeta_amarilla"
  | "tarjeta_roja"
  | "cambio_entra"
  | "cambio_sale"
  | "autogol";
export type EstadoSolicitud = "pendiente" | "aprobado" | "rechazado";
export type TipoVideo = "partido" | "clip";
export type CategoriaJugadorDestacado = "top" | "flojo";
export type RolPlantillaRival = "jugador" | "entrenador" | "delegado";
export type TipoDocumentoRival = "hoja_partido" | "pre_partido";
export type TipoGol =
  | "juego_asociativo"
  | "transicion_ofensiva"
  | "juego_vertical"
  | "centro_lateral"
  | "error_propio"
  | "abp"
  | "situacion_1v1"
  | "situacion_area"
  | "propia_puerta";
export type TipoAbp =
  | "corner"
  | "falta_lateral"
  | "falta_directa"
  | "saque_banda"
  | "penalti";
export type JuegoAsociativoTipo = "tiro_exterior" | "centro_lateral" | "rechace" | "1vs1";
export type SuperficieGol =
  | "pierna_derecha"
  | "pierna_izquierda"
  | "cabeza"
  | "otro";
export type CategoriaNorma = "entrenamiento" | "partido" | "generales";
export type CategoriaTarea =
  | "activacion"
  | "ataque_defensas"
  | "doble_areas"
  | "defensa"
  | "posesion"
  | "finalizacion"
  | "partidos"
  | "rueda_pases"
  | "abp"
  | "plan_partido";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
  public: {
    Tables: {
      usuarios: {
        Row: {
          id: string;
          nombre: string;
          email: string;
          rol: Rol;
          activo: boolean;
          created_at: string;
          calendario_token: string;
        };
        Insert: {
          id: string;
          nombre: string;
          email: string;
          rol: Rol;
          activo?: boolean;
          created_at?: string;
          calendario_token?: string;
        };
        Update: Partial<Database["public"]["Tables"]["usuarios"]["Insert"]>;
        Relationships: [];
      };
      estados: {
        Row: {
          id: string;
          nombre: string;
          color: string;
          tipo: TipoEstado;
          activo: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          color: string;
          tipo: TipoEstado;
          activo?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["estados"]["Insert"]>;
        Relationships: [];
      };
      etiquetas: {
        Row: {
          id: string;
          nombre: string;
          color: string;
          orden: number;
          activo: boolean;
          requiere_jugador: boolean;
          requiere_zona: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          color: string;
          orden?: number;
          activo?: boolean;
          requiere_jugador?: boolean;
          requiere_zona?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["etiquetas"]["Insert"]>;
        Relationships: [];
      };
      etiquetas_partido: {
        Row: {
          id: string;
          partido_id: string;
          etiqueta_id: string;
          jugador_id: string | null;
          minuto: number | null;
          segundo: number | null;
          parte: number;
          notas: string | null;
          pos_x: number | null;
          pos_y: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          partido_id: string;
          etiqueta_id: string;
          jugador_id?: string | null;
          minuto?: number | null;
          segundo?: number | null;
          parte?: number;
          notas?: string | null;
          pos_x?: number | null;
          pos_y?: number | null;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["etiquetas_partido"]["Insert"]
        >;
        Relationships: [];
      };
      ejercicios: {
        Row: {
          id: string;
          nombre: string;
          descripcion: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          descripcion?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["ejercicios"]["Insert"]>;
        Relationships: [];
      };
      jugadores: {
        Row: {
          id: string;
          nombre: string;
          apellidos: string;
          alias: string | null;
          dorsal: number | null;
          posicion: string | null;
          pierna_dominante: PiernaDominante | null;
          fecha_nacimiento: string | null;
          foto_url: string | null;
          equipo_anterior: string | null;
          contacto_padre_nombre: string | null;
          contacto_padre_telefono: string | null;
          contacto_madre_nombre: string | null;
          contacto_madre_telefono: string | null;
          contacto_email: string | null;
          notas_medicas: string | null;
          fecha_alta: string;
          activo: boolean;
          es_capitan: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          apellidos: string;
          alias?: string | null;
          dorsal?: number | null;
          posicion?: string | null;
          pierna_dominante?: PiernaDominante | null;
          fecha_nacimiento?: string | null;
          foto_url?: string | null;
          equipo_anterior?: string | null;
          contacto_padre_nombre?: string | null;
          contacto_padre_telefono?: string | null;
          contacto_madre_nombre?: string | null;
          contacto_madre_telefono?: string | null;
          contacto_email?: string | null;
          notas_medicas?: string | null;
          fecha_alta?: string;
          activo?: boolean;
          es_capitan?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["jugadores"]["Insert"]>;
        Relationships: [];
      };
      entrenamientos: {
        Row: {
          id: string;
          fecha: string;
          hora_inicio: string | null;
          hora_fin: string | null;
          lugar: string | null;
          objetivos: string | null;
          // Cabecera de sesión al estilo de la plantilla de PowerPoint: qué
          // rival o torneo viene esta semana, en qué microciclo del bloque
          // de trabajo está, quién falta, la charla previa y el material a
          // preparar. "objetivos" ya hace de "Obj. semanal".
          rival_torneo: string | null;
          microciclo: string | null;
          bajas: string | null;
          charla: string | null;
          material: string | null;
          tarea_1: string | null;
          tarea_2: string | null;
          tarea_3: string | null;
          tarea_4: string | null;
          tarea_1_ejercicio_id: string | null;
          tarea_2_ejercicio_id: string | null;
          tarea_3_ejercicio_id: string | null;
          tarea_4_ejercicio_id: string | null;
          tarea_1_categoria: CategoriaTarea | null;
          tarea_2_categoria: CategoriaTarea | null;
          tarea_3_categoria: CategoriaTarea | null;
          tarea_4_categoria: CategoriaTarea | null;
          tarea_1_minutos: number | null;
          tarea_2_minutos: number | null;
          tarea_3_minutos: number | null;
          tarea_4_minutos: number | null;
          // Detalle de cada tarea igual que en la plantilla: dimensiones
          // (D), series/espacios (E), tiempo tal cual se escribe ("2x10'",
          // T) y los objetivos de cada fase por separado.
          tarea_1_dimension: string | null;
          tarea_1_series: string | null;
          tarea_1_tiempo: string | null;
          tarea_1_objetivos_def: string | null;
          tarea_1_objetivos_ofe: string | null;
          tarea_2_dimension: string | null;
          tarea_2_series: string | null;
          tarea_2_tiempo: string | null;
          tarea_2_objetivos_def: string | null;
          tarea_2_objetivos_ofe: string | null;
          tarea_3_dimension: string | null;
          tarea_3_series: string | null;
          tarea_3_tiempo: string | null;
          tarea_3_objetivos_def: string | null;
          tarea_3_objetivos_ofe: string | null;
          tarea_4_dimension: string | null;
          tarea_4_series: string | null;
          tarea_4_tiempo: string | null;
          tarea_4_objetivos_def: string | null;
          tarea_4_objetivos_ofe: string | null;
          // Imagen del ejercicio (diagrama táctico), rotación de jugadores
          // por grupos, reglas de provocación y observaciones — el resto de
          // la plantilla que faltaba por cada tarea.
          tarea_1_imagen_url: string | null;
          tarea_1_rotacion: string | null;
          tarea_1_reglas_provocacion: string | null;
          tarea_1_observaciones: string | null;
          tarea_2_imagen_url: string | null;
          tarea_2_rotacion: string | null;
          tarea_2_reglas_provocacion: string | null;
          tarea_2_observaciones: string | null;
          tarea_3_imagen_url: string | null;
          tarea_3_rotacion: string | null;
          tarea_3_reglas_provocacion: string | null;
          tarea_3_observaciones: string | null;
          tarea_4_imagen_url: string | null;
          tarea_4_rotacion: string | null;
          tarea_4_reglas_provocacion: string | null;
          tarea_4_observaciones: string | null;
          // Quién de los dos entrenadores lleva cada tarea (Campos/Paco),
          // igual que la fila "Campos: / Paco:" de la plantilla.
          tarea_1_rol_campos: string | null;
          tarea_1_rol_paco: string | null;
          tarea_1_rol_felipe: string | null;
          tarea_1_rol_edu: string | null;
          tarea_2_rol_campos: string | null;
          tarea_2_rol_paco: string | null;
          tarea_2_rol_felipe: string | null;
          tarea_2_rol_edu: string | null;
          tarea_3_rol_campos: string | null;
          tarea_3_rol_paco: string | null;
          tarea_3_rol_felipe: string | null;
          tarea_3_rol_edu: string | null;
          tarea_4_rol_campos: string | null;
          tarea_4_rol_paco: string | null;
          tarea_4_rol_felipe: string | null;
          tarea_4_rol_edu: string | null;
          // Trabajo extra que no forma parte de ninguna de las 4 tareas con
          // diagrama (p.ej. un repaso de ABP al final de la sesión): se
          // describe a mano en "notas", pero necesita categoría y minutos
          // propios para contar en el resumen de "Tareas trabajadas".
          extra_categoria: CategoriaTarea | null;
          extra_minutos: number | null;
          notas: string | null;
          documento_url: string | null;
          // Cabecera extra, tabla de objetivos y diagramas de la ficha de
          // sesión (formato en src/lib/ficha-entrenamiento.ts).
          ficha: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          fecha: string;
          hora_inicio?: string | null;
          hora_fin?: string | null;
          lugar?: string | null;
          objetivos?: string | null;
          rival_torneo?: string | null;
          microciclo?: string | null;
          bajas?: string | null;
          charla?: string | null;
          material?: string | null;
          tarea_1?: string | null;
          tarea_2?: string | null;
          tarea_3?: string | null;
          tarea_4?: string | null;
          tarea_1_ejercicio_id?: string | null;
          tarea_2_ejercicio_id?: string | null;
          tarea_3_ejercicio_id?: string | null;
          tarea_4_ejercicio_id?: string | null;
          tarea_1_categoria?: CategoriaTarea | null;
          tarea_2_categoria?: CategoriaTarea | null;
          tarea_3_categoria?: CategoriaTarea | null;
          tarea_4_categoria?: CategoriaTarea | null;
          tarea_1_minutos?: number | null;
          tarea_2_minutos?: number | null;
          tarea_3_minutos?: number | null;
          tarea_4_minutos?: number | null;
          tarea_1_dimension?: string | null;
          tarea_1_series?: string | null;
          tarea_1_tiempo?: string | null;
          tarea_1_objetivos_def?: string | null;
          tarea_1_objetivos_ofe?: string | null;
          tarea_2_dimension?: string | null;
          tarea_2_series?: string | null;
          tarea_2_tiempo?: string | null;
          tarea_2_objetivos_def?: string | null;
          tarea_2_objetivos_ofe?: string | null;
          tarea_3_dimension?: string | null;
          tarea_3_series?: string | null;
          tarea_3_tiempo?: string | null;
          tarea_3_objetivos_def?: string | null;
          tarea_3_objetivos_ofe?: string | null;
          tarea_4_dimension?: string | null;
          tarea_4_series?: string | null;
          tarea_4_tiempo?: string | null;
          tarea_4_objetivos_def?: string | null;
          tarea_4_objetivos_ofe?: string | null;
          tarea_1_imagen_url?: string | null;
          tarea_1_rotacion?: string | null;
          tarea_1_reglas_provocacion?: string | null;
          tarea_1_observaciones?: string | null;
          tarea_2_imagen_url?: string | null;
          tarea_2_rotacion?: string | null;
          tarea_2_reglas_provocacion?: string | null;
          tarea_2_observaciones?: string | null;
          tarea_3_imagen_url?: string | null;
          tarea_3_rotacion?: string | null;
          tarea_3_reglas_provocacion?: string | null;
          tarea_3_observaciones?: string | null;
          tarea_4_imagen_url?: string | null;
          tarea_4_rotacion?: string | null;
          tarea_4_reglas_provocacion?: string | null;
          tarea_4_observaciones?: string | null;
          tarea_1_rol_campos?: string | null;
          tarea_1_rol_paco?: string | null;
          tarea_1_rol_felipe?: string | null;
          tarea_1_rol_edu?: string | null;
          tarea_2_rol_campos?: string | null;
          tarea_2_rol_paco?: string | null;
          tarea_2_rol_felipe?: string | null;
          tarea_2_rol_edu?: string | null;
          tarea_3_rol_campos?: string | null;
          tarea_3_rol_paco?: string | null;
          tarea_3_rol_felipe?: string | null;
          tarea_3_rol_edu?: string | null;
          tarea_4_rol_campos?: string | null;
          tarea_4_rol_paco?: string | null;
          tarea_4_rol_felipe?: string | null;
          tarea_4_rol_edu?: string | null;
          extra_categoria?: CategoriaTarea | null;
          extra_minutos?: number | null;
          notas?: string | null;
          documento_url?: string | null;
          ficha?: Json | null;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["entrenamientos"]["Insert"]
        >;
        Relationships: [];
      };
      asistencias_entrenamiento: {
        Row: {
          id: string;
          entrenamiento_id: string;
          jugador_id: string;
          estado_id: string | null;
          notas: string | null;
        };
        Insert: {
          id?: string;
          entrenamiento_id: string;
          jugador_id: string;
          estado_id?: string | null;
          notas?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["asistencias_entrenamiento"]["Insert"]
        >;
        Relationships: [];
      };
      partidos: {
        Row: {
          id: string;
          fecha: string;
          hora: string | null;
          competicion: Competicion;
          fase: FaseTemporada;
          rival: string;
          local_visitante: LocalVisitante;
          lugar: string | null;
          resultado_favor: number | null;
          resultado_contra: number | null;
          notas: string | null;
          foto_rival_url: string | null;
          rival_scouting_id: string | null;
          // Capitán del partido (jugador); null si no se ha marcado.
          capitan_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          fecha: string;
          hora?: string | null;
          competicion: Competicion;
          fase?: FaseTemporada;
          rival: string;
          local_visitante: LocalVisitante;
          lugar?: string | null;
          resultado_favor?: number | null;
          resultado_contra?: number | null;
          notas?: string | null;
          foto_rival_url?: string | null;
          rival_scouting_id?: string | null;
          capitan_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["partidos"]["Insert"]>;
        Relationships: [];
      };
      convocatorias: {
        Row: {
          id: string;
          partido_id: string;
          jugador_id: string;
          convocado: boolean;
          motivo_no_convocado: string | null;
        };
        Insert: {
          id?: string;
          partido_id: string;
          jugador_id: string;
          convocado?: boolean;
          motivo_no_convocado?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["convocatorias"]["Insert"]
        >;
        Relationships: [];
      };
      alineaciones: {
        Row: {
          id: string;
          partido_id: string;
          jugador_id: string | null;
          nombre_libre: string | null;
          titular: boolean;
          posicion_jugada: string | null;
          minuto_entra: number | null;
          minuto_sale: number | null;
          pos_x: number | null;
          pos_y: number | null;
        };
        Insert: {
          id?: string;
          partido_id: string;
          jugador_id?: string | null;
          nombre_libre?: string | null;
          titular?: boolean;
          posicion_jugada?: string | null;
          minuto_entra?: number | null;
          minuto_sale?: number | null;
          pos_x?: number | null;
          pos_y?: number | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["alineaciones"]["Insert"]
        >;
        Relationships: [];
      };
      alineaciones_finales: {
        Row: {
          id: string;
          partido_id: string;
          jugador_id: string | null;
          nombre_libre: string | null;
          titular: boolean;
          posicion_jugada: string | null;
          pos_x: number | null;
          pos_y: number | null;
        };
        Insert: {
          id?: string;
          partido_id: string;
          jugador_id?: string | null;
          nombre_libre?: string | null;
          titular?: boolean;
          posicion_jugada?: string | null;
          pos_x?: number | null;
          pos_y?: number | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["alineaciones_finales"]["Insert"]
        >;
        Relationships: [];
      };
      campogramas: {
        Row: {
          id: string;
          nombre: string;
          notas: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          notas?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["campogramas"]["Insert"]>;
        Relationships: [];
      };
      campograma_jugadores: {
        Row: {
          id: string;
          campograma_id: string;
          jugador_id: string;
          titular: boolean;
          posicion_jugada: string | null;
          pos_x: number | null;
          pos_y: number | null;
          orden: number | null;
        };
        Insert: {
          id?: string;
          campograma_id: string;
          jugador_id: string;
          titular?: boolean;
          posicion_jugada?: string | null;
          pos_x?: number | null;
          pos_y?: number | null;
          orden?: number | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["campograma_jugadores"]["Insert"]
        >;
        Relationships: [];
      };
      campograma_rivales: {
        Row: {
          id: string;
          campograma_id: string;
          nombre: string;
          dorsal: number | null;
          posicion_jugada: string | null;
          pos_x: number | null;
          pos_y: number | null;
          orden: number | null;
        };
        Insert: {
          id?: string;
          campograma_id: string;
          nombre: string;
          dorsal?: number | null;
          posicion_jugada?: string | null;
          pos_x?: number | null;
          pos_y?: number | null;
          orden?: number | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["campograma_rivales"]["Insert"]
        >;
        Relationships: [];
      };
      eventos_partido: {
        Row: {
          id: string;
          partido_id: string;
          jugador_id: string | null;
          tipo: TipoEventoPartido;
          minuto: number | null;
          a_favor: boolean;
          tipo_gol: TipoGol | null;
          pos_x: number | null;
          pos_y: number | null;
          abp_tipo: TipoAbp | null;
          pos_x_centro: number | null;
          pos_y_centro: number | null;
          cambio_grupo_id: string | null;
          nombre_libre: string | null;
          notas: string | null;
          juego_asociativo_tipo: JuegoAsociativoTipo | null;
          superficie_gol: SuperficieGol | null;
        };
        Insert: {
          id?: string;
          partido_id: string;
          jugador_id?: string | null;
          tipo: TipoEventoPartido;
          minuto?: number | null;
          a_favor?: boolean;
          tipo_gol?: TipoGol | null;
          pos_x?: number | null;
          pos_y?: number | null;
          abp_tipo?: TipoAbp | null;
          pos_x_centro?: number | null;
          pos_y_centro?: number | null;
          cambio_grupo_id?: string | null;
          nombre_libre?: string | null;
          notas?: string | null;
          juego_asociativo_tipo?: JuegoAsociativoTipo | null;
          superficie_gol?: SuperficieGol | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["eventos_partido"]["Insert"]
        >;
        Relationships: [];
      };
      valoraciones_partido: {
        Row: {
          id: string;
          partido_id: string;
          valoracion_general: string | null;
          rating_equipo: number | null;
        };
        Insert: {
          id?: string;
          partido_id: string;
          valoracion_general?: string | null;
          rating_equipo?: number | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["valoraciones_partido"]["Insert"]
        >;
        Relationships: [];
      };
      valoraciones_jugador: {
        Row: {
          id: string;
          jugador_id: string;
          fecha: string;
          tecnica: number | null;
          fisico: number | null;
          tactica: number | null;
          actitud: number | null;
          notas: string | null;
        };
        Insert: {
          id?: string;
          jugador_id: string;
          fecha?: string;
          tecnica?: number | null;
          fisico?: number | null;
          tactica?: number | null;
          actitud?: number | null;
          notas?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["valoraciones_jugador"]["Insert"]
        >;
        Relationships: [];
      };
      lesiones: {
        Row: {
          id: string;
          jugador_id: string;
          fecha_inicio: string;
          tipo: string;
          mecanismo: string | null;
          fecha_prevista_alta: string | null;
          fecha_alta_real: string | null;
          notas: string | null;
        };
        Insert: {
          id?: string;
          jugador_id: string;
          fecha_inicio: string;
          tipo: string;
          mecanismo?: string | null;
          fecha_prevista_alta?: string | null;
          fecha_alta_real?: string | null;
          notas?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["lesiones"]["Insert"]>;
        Relationships: [];
      };
      lesion_sesiones_readaptacion: {
        Row: {
          id: string;
          lesion_id: string;
          fecha: string;
          horario: string | null;
          notas: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          lesion_id: string;
          fecha?: string;
          horario?: string | null;
          notas?: string | null;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["lesion_sesiones_readaptacion"]["Insert"]
        >;
        Relationships: [];
      };
      rivales_scouting: {
        Row: {
          id: string;
          nombre: string;
          foto_url: string | null;
          sistema_juego: string | null;
          fase_ofensiva: string | null;
          fase_defensiva: string | null;
          transicion_ofensiva: string | null;
          transicion_defensiva: string | null;
          abp: string | null;
          notas: string | null;
          color_camiseta: string | null;
          color_pantalon: string | null;
          color_medias: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          foto_url?: string | null;
          sistema_juego?: string | null;
          fase_ofensiva?: string | null;
          fase_defensiva?: string | null;
          transicion_ofensiva?: string | null;
          transicion_defensiva?: string | null;
          abp?: string | null;
          notas?: string | null;
          color_camiseta?: string | null;
          color_pantalon?: string | null;
          color_medias?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["rivales_scouting"]["Insert"]
        >;
        Relationships: [];
      };
      rivales_jugadores_destacados: {
        Row: {
          id: string;
          rival_id: string;
          nombre: string;
          dorsal: number | null;
          categoria: CategoriaJugadorDestacado;
          notas: string | null;
          created_at: string;
          plantilla_id: string | null;
        };
        Insert: {
          id?: string;
          rival_id: string;
          nombre: string;
          dorsal?: number | null;
          categoria: CategoriaJugadorDestacado;
          notas?: string | null;
          created_at?: string;
          plantilla_id?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["rivales_jugadores_destacados"]["Insert"]
        >;
        Relationships: [];
      };
      rivales_plantilla: {
        Row: {
          id: string;
          rival_id: string;
          nombre: string;
          dorsal: number | null;
          rol: RolPlantillaRival;
          curso: number | null;
          equipo_temporada_anterior: string | null;
          categoria_temporada_anterior: string | null;
          clasificacion_temporada_anterior: string | null;
          notas: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          rival_id: string;
          nombre: string;
          dorsal?: number | null;
          rol?: RolPlantillaRival;
          curso?: number | null;
          equipo_temporada_anterior?: string | null;
          categoria_temporada_anterior?: string | null;
          clasificacion_temporada_anterior?: string | null;
          notas?: string | null;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["rivales_plantilla"]["Insert"]
        >;
        Relationships: [];
      };
      rivales_alineacion: {
        Row: {
          id: string;
          rival_id: string;
          nombre: string | null;
          dorsal: number | null;
          posicion_jugada: string | null;
          pos_x: number;
          pos_y: number;
          orden: number | null;
          suplente: boolean;
        };
        Insert: {
          id?: string;
          rival_id: string;
          nombre?: string | null;
          dorsal?: number | null;
          posicion_jugada?: string | null;
          pos_x: number;
          pos_y: number;
          orden?: number | null;
          suplente?: boolean;
        };
        Update: Partial<
          Database["public"]["Tables"]["rivales_alineacion"]["Insert"]
        >;
        Relationships: [];
      };
      rivales_goles_intervalo: {
        Row: {
          id: string;
          rival_id: string;
          intervalo: IntervaloGol;
          goles_favor: number;
          goles_contra: number;
        };
        Insert: {
          id?: string;
          rival_id: string;
          intervalo: IntervaloGol;
          goles_favor?: number;
          goles_contra?: number;
        };
        Update: Partial<
          Database["public"]["Tables"]["rivales_goles_intervalo"]["Insert"]
        >;
        Relationships: [];
      };
      rivales_documentos: {
        Row: {
          id: string;
          rival_id: string;
          nombre: string;
          archivo_url: string;
          tipo: TipoDocumentoRival;
          created_at: string;
        };
        Insert: {
          id?: string;
          rival_id: string;
          nombre: string;
          archivo_url: string;
          tipo?: TipoDocumentoRival;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["rivales_documentos"]["Insert"]
        >;
        Relationships: [];
      };
      solicitudes_acceso: {
        Row: {
          id: string;
          nombre: string;
          email: string;
          mensaje: string | null;
          fecha_solicitud: string;
          estado: EstadoSolicitud;
          user_id: string | null;
        };
        Insert: {
          id?: string;
          nombre: string;
          email: string;
          mensaje?: string | null;
          fecha_solicitud?: string;
          estado?: EstadoSolicitud;
          user_id?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["solicitudes_acceso"]["Insert"]
        >;
        Relationships: [];
      };
      videos: {
        Row: {
          id: string;
          titulo: string;
          url: string;
          tipo: TipoVideo;
          partido_id: string | null;
          fecha: string;
          notas: string | null;
          created_at: string;
          evento_id: string | null;
          segundo_inicio: number | null;
          segundo_fin: number | null;
          storage_path: string | null;
        };
        Insert: {
          id?: string;
          titulo: string;
          url: string;
          tipo: TipoVideo;
          partido_id?: string | null;
          fecha?: string;
          notas?: string | null;
          created_at?: string;
          evento_id?: string | null;
          segundo_inicio?: number | null;
          segundo_fin?: number | null;
          storage_path?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["videos"]["Insert"]>;
        Relationships: [];
      };
      videos_sesiones: {
        Row: {
          id: string;
          titulo: string;
          notas: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          titulo: string;
          notas?: string | null;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["videos_sesiones"]["Insert"]
        >;
        Relationships: [];
      };
      videos_sesion_clips: {
        Row: {
          id: string;
          sesion_id: string;
          video_id: string;
          orden: number;
        };
        Insert: {
          id?: string;
          sesion_id: string;
          video_id: string;
          orden?: number;
        };
        Update: Partial<
          Database["public"]["Tables"]["videos_sesion_clips"]["Insert"]
        >;
        Relationships: [];
      };
      horario_entrenamiento: {
        Row: {
          id: string;
          dia_semana: number;
          hora_inicio: string | null;
          hora_fin: string | null;
          lugar: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          dia_semana: number;
          hora_inicio?: string | null;
          hora_fin?: string | null;
          lugar?: string | null;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["horario_entrenamiento"]["Insert"]
        >;
        Relationships: [];
      };
      recordatorios: {
        Row: {
          id: string;
          texto: string;
          completado: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          texto: string;
          completado?: boolean;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["recordatorios"]["Insert"]
        >;
        Relationships: [];
      };
      notas: {
        Row: {
          id: string;
          texto: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          texto: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["notas"]["Insert"]>;
        Relationships: [];
      };
      planificacion_dias: {
        Row: {
          id: string;
          fecha: string;
          entrena: boolean;
          hora: string | null;
          nota: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          fecha: string;
          entrena?: boolean;
          hora?: string | null;
          nota?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["planificacion_dias"]["Insert"]>;
        Relationships: [];
      };
      planificacion_ausencias: {
        Row: {
          id: string;
          jugador_id: string;
          fecha_inicio: string;
          fecha_fin: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          jugador_id: string;
          fecha_inicio: string;
          fecha_fin: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["planificacion_ausencias"]["Insert"]>;
        Relationships: [];
      };
      multas: {
        Row: {
          id: string;
          jugador_id: string;
          categoria: CategoriaNorma;
          norma: string;
          puntos: number;
          fecha: string;
          resuelta: boolean;
          notas: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          jugador_id: string;
          categoria: CategoriaNorma;
          norma: string;
          puntos: number;
          fecha?: string;
          resuelta?: boolean;
          notas?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["multas"]["Insert"]>;
        Relationships: [];
      };
      jugadas_abp: {
        Row: {
          id: string;
          nombre: string;
          fase: "ofensivo" | "defensivo";
          tipo: "corner" | "falta_directa" | "falta_lateral" | "falta_frontal";
          diagrama: Json | null;
          jugadores: Json;
          notas: string | null;
          orden: number;
          created_at: string;
          partido_id: string | null;
          origen_id: string | null;
        };
        Insert: {
          id?: string;
          nombre: string;
          fase?: "ofensivo" | "defensivo";
          tipo?: "corner" | "falta_directa" | "falta_lateral" | "falta_frontal";
          diagrama?: Json | null;
          jugadores?: Json;
          notas?: string | null;
          orden?: number;
          created_at?: string;
          partido_id?: string | null;
          origen_id?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["jugadas_abp"]["Insert"]>;
        Relationships: [];
      };
      hojas_partido: {
        Row: {
          id: string;
          partido_id: string;
          datos: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          partido_id: string;
          datos?: Json;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["hojas_partido"]["Insert"]>;
        Relationships: [];
      };
      competicion_viernes: {
        Row: {
          id: string;
          fecha: string;
          ronda: number;
          jugador_id: string;
          tipo: "perfil_derecho" | "perfil_izquierdo" | "penalti";
          puntos: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          fecha: string;
          ronda: number;
          jugador_id: string;
          tipo: "perfil_derecho" | "perfil_izquierdo" | "penalti";
          puntos: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["competicion_viernes"]["Insert"]>;
        Relationships: [];
      };
      liga_eventos: {
        Row: {
          id: string;
          jornada: number;
          acta: string;
          equipo: string;
          jugador: string;
          tipo: string;
          minuto: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          jornada: number;
          acta: string;
          equipo: string;
          jugador: string;
          tipo: string;
          minuto?: number | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["liga_eventos"]["Insert"]>;
        Relationships: [];
      };
      liga_partidos: {
        Row: {
          id: string;
          jornada: number;
          fecha: string | null;
          local: string;
          visitante: string;
          goles_local: number | null;
          goles_visitante: number | null;
          hora: string | null;
          acta: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          jornada: number;
          fecha?: string | null;
          local: string;
          visitante: string;
          goles_local?: number | null;
          goles_visitante?: number | null;
          hora?: string | null;
          acta?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["liga_partidos"]["Insert"]>;
        Relationships: [];
      };
      presentaciones_partido: {
        Row: {
          id: string;
          partido_id: string;
          diapositivas: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          partido_id: string;
          diapositivas?: Json;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["presentaciones_partido"]["Insert"]>;
        Relationships: [];
      };
      tareas_guardadas: {
        Row: {
          id: string;
          nombre: string;
          datos: Json;
          imagen_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          datos?: Json;
          imagen_url?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["tareas_guardadas"]["Insert"]>;
        Relationships: [];
      };
      normas: {
        Row: {
          id: string;
          categoria: CategoriaNorma;
          texto: string;
          puntos: number;
          orden: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          categoria: CategoriaNorma;
          texto: string;
          puntos?: number;
          orden?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["normas"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_staff_or_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
