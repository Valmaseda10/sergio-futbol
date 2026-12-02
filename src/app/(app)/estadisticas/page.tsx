"use client";

import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { localDb } from "@/lib/db/local-db";
import { useSincronizacionInicialCompleta, useOnlineStatus } from "@/lib/db/sync";
import { TemporadaSelector } from "@/components/temporada-selector";
import { useTemporadaSeleccionada } from "@/lib/hooks/use-temporada-seleccionada";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResultadosChart } from "@/components/estadisticas/resultados-chart";
import { AsistenciaChart } from "@/components/estadisticas/asistencia-chart";
import { GoleadoresChart } from "@/components/estadisticas/goleadores-chart";
import { TiposGolChart } from "@/components/estadisticas/tipos-gol-chart";
import { MapaGoles } from "@/components/estadisticas/mapa-goles";
import { GolesIntervaloChart } from "@/components/estadisticas/goles-intervalo-chart";
import { JugadoresTable } from "@/components/estadisticas/jugadores-table";
import { BalanceTemporada } from "@/components/estadisticas/balance-temporada";
import { EtiquetasResumen } from "@/components/estadisticas/etiquetas-resumen";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Printer } from "lucide-react";
import { PdfWatermark } from "@/components/branding/pdf-watermark";
import {
  DURACION_PARTIDO_MINUTOS,
  calcularAsistenciaEquipoPorSesion,
  calcularGolesPorIntervalo,
  calcularGolesPorTipo,
  calcularResumenEquipo,
  calcularStatsJugadores,
} from "@/lib/estadisticas";
import { TIPOS_GOL, TIPO_ABP_LABEL, TIPO_JUEGO_ASOCIATIVO_LABEL } from "@/lib/validations/gol";
import { temporadaDeFecha } from "@/lib/temporada";
import { claveEquipo } from "@/lib/clasificacion";

type FaseSel = "todas" | "pretemporada" | "liga";

const FASES: { value: FaseSel; label: string }[] = [
  { value: "todas", label: "Total" },
  { value: "pretemporada", label: "Pretemporada" },
  { value: "liga", label: "Liga" },
];

function FaseBotones({
  value,
  onChange,
  className,
}: {
  value: FaseSel;
  onChange: (v: FaseSel) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex gap-1.5 print:hidden", className)}>
      {FASES.map((f) => (
        <button
          key={f.value}
          type="button"
          onClick={() => onChange(f.value)}
          className={cn(
            "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
            value === f.value
              ? "border-primary bg-primary text-primary-foreground"
              : "border-input text-muted-foreground hover:bg-muted",
          )}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}

function hoyISO() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export default function EstadisticasPage() {
  const hoy = hoyISO();
  const haSincronizado = useSincronizacionInicialCompleta();
  const online = useOnlineStatus();
  const [faseSel, setFaseSel] = useState<FaseSel>("todas");

  const jugadores = useLiveQuery(
    () => localDb.jugadores.filter((j) => j.activo).toArray(),
    [],
    [],
  );
  const partidos = useLiveQuery(() => localDb.partidos.toArray(), [], []);
  const ligaPartidos = useLiveQuery(() => localDb.liga_partidos.toArray(), [], []);
  const eventos = useLiveQuery(
    () => localDb.eventos_partido.toArray(),
    [],
    [],
  );
  const convocatorias = useLiveQuery(
    () => localDb.convocatorias.filter((c) => c.convocado).toArray(),
    [],
    [],
  );
  const alineaciones = useLiveQuery(
    () => localDb.alineaciones.toArray(),
    [],
    [],
  );
  const entrenamientos = useLiveQuery(
    () => localDb.entrenamientos.toArray(),
    [],
    [],
  );
  const asistencias = useLiveQuery(
    () => localDb.asistencias_entrenamiento.toArray(),
    [],
    [],
  );
  const estados = useLiveQuery(() => localDb.estados.toArray(), [], []);
  const etiquetasDef = useLiveQuery(() => localDb.etiquetas.toArray(), [], []);
  const etiquetasPartidoTodas = useLiveQuery(
    () => localDb.etiquetas_partido.toArray(),
    [],
    [],
  );
  // Se necesitan también los jugadores dados de baja: uno etiquetado en un
  // partido de esta temporada no debería desaparecer del resumen solo por
  // no estar ya activo.
  const jugadoresTodos = useLiveQuery(() => localDb.jugadores.toArray(), [], []);

  const { temporada: temporadaSel } = useTemporadaSeleccionada();

  const partidosTemporada = useMemo(
    () =>
      partidos.filter(
        (p) =>
          temporadaDeFecha(p.fecha) === temporadaSel &&
          (faseSel === "todas" || p.fase === faseSel),
      ),
    [partidos, temporadaSel, faseSel],
  );
  const partidoIdsTemporada = useMemo(
    () => new Set(partidosTemporada.map((p) => p.id)),
    [partidosTemporada],
  );
  const eventosTemporada = useMemo(
    () => eventos.filter((e) => partidoIdsTemporada.has(e.partido_id)),
    [eventos, partidoIdsTemporada],
  );
  const convocatoriasTemporada = useMemo(
    () => convocatorias.filter((c) => partidoIdsTemporada.has(c.partido_id)),
    [convocatorias, partidoIdsTemporada],
  );
  const alineacionesTemporada = useMemo(
    () => alineaciones.filter((a) => partidoIdsTemporada.has(a.partido_id)),
    [alineaciones, partidoIdsTemporada],
  );
  const entrenamientosTemporada = useMemo(
    () => entrenamientos.filter((e) => temporadaDeFecha(e.fecha) === temporadaSel),
    [entrenamientos, temporadaSel],
  );
  const entrenamientoIdsTemporada = useMemo(
    () => new Set(entrenamientosTemporada.map((e) => e.id)),
    [entrenamientosTemporada],
  );
  const asistenciasTemporada = useMemo(
    () => asistencias.filter((a) => entrenamientoIdsTemporada.has(a.entrenamiento_id)),
    [asistencias, entrenamientoIdsTemporada],
  );

  const partidosJugados = useMemo(
    () =>
      partidosTemporada
        .filter((p) => p.resultado_favor != null && p.resultado_contra != null)
        .sort((a, b) => a.fecha.localeCompare(b.fecha))
        .map((p) => ({
          id: p.id,
          fecha: p.fecha,
          rival: p.rival,
          resultado_favor: p.resultado_favor as number,
          resultado_contra: p.resultado_contra as number,
        })),
    [partidosTemporada],
  );

  const ultimosPartidos = useMemo(
    () => partidosJugados.slice(-5),
    [partidosJugados],
  );

  const entrenamientosPasados = useMemo(
    () => entrenamientosTemporada.filter((e) => e.fecha <= hoy),
    [entrenamientosTemporada, hoy],
  );

  const asistenciasConNombre = useMemo(() => {
    const nombrePorEstado = new Map(estados.map((e) => [e.id, e.nombre]));
    return asistenciasTemporada
      .filter((a) => a.estado_id)
      .map((a) => ({
        entrenamiento_id: a.entrenamiento_id,
        jugador_id: a.jugador_id,
        estado_nombre: nombrePorEstado.get(a.estado_id as string) ?? "",
      }));
  }, [asistenciasTemporada, estados]);

  const resumen = useMemo(
    () => calcularResumenEquipo(partidosJugados),
    [partidosJugados],
  );

  const asistenciaEquipo = useMemo(
    () =>
      calcularAsistenciaEquipoPorSesion(
        entrenamientosPasados,
        asistenciasConNombre,
        jugadores.length,
      ),
    [entrenamientosPasados, asistenciasConNombre, jugadores],
  );

  const statsJugadores = useMemo(
    () =>
      calcularStatsJugadores(
        jugadores,
        eventosTemporada,
        convocatoriasTemporada,
        alineacionesTemporada,
        entrenamientosPasados,
        asistenciasConNombre,
        hoy,
      ),
    [
      jugadores,
      eventosTemporada,
      convocatoriasTemporada,
      alineacionesTemporada,
      entrenamientosPasados,
      asistenciasConNombre,
      hoy,
    ],
  );

  const goleadores = useMemo(
    () =>
      statsJugadores
        .filter((j) => j.goles > 0)
        .sort((a, b) => b.goles - a.goles)
        .slice(0, 5)
        .map((j) => ({ nombre: `${j.nombre} ${j.apellidos}`, goles: j.goles })),
    [statsJugadores],
  );

  const datosResultados = useMemo(
    () =>
      partidosJugados.map((p) => ({
        rival: `${p.rival} (${new Date(`${p.fecha}T00:00:00`).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit" })})`,
        Favor: p.resultado_favor,
        Contra: p.resultado_contra,
      })),
    [partidosJugados],
  );

  const goles = useMemo(
    () =>
      eventosTemporada
        .filter((e) => e.tipo_gol != null)
        .map((e) => ({ a_favor: e.a_favor, tipo_gol: e.tipo_gol as string })),
    [eventosTemporada],
  );
  const datosGoles = useMemo(
    () => calcularGolesPorTipo(goles, TIPOS_GOL),
    [goles],
  );
  const hayGoles = useMemo(
    () => datosGoles.some((d) => d.Favor > 0 || d.Contra > 0),
    [datosGoles],
  );

  const rivalPorPartidoId = useMemo(
    () => new Map(partidosTemporada.map((p) => [p.id, p.rival])),
    [partidosTemporada],
  );

  // Todos los goles (también los que no tienen ubicación en el campo): el
  // mapa dibuja solo los ubicados y el listado los recoge todos.
  const golesUbicacion = useMemo(() => {
    const partidoPorId = new Map(partidosTemporada.map((p) => [p.id, p]));
    const jugadoresPorId = new Map(jugadoresTodos.map((j) => [j.id, j]));
    const nombreJugador = (id: string | null, libre: string | null) => {
      const j = id ? jugadoresPorId.get(id) : null;
      return j ? j.alias || `${j.nombre} ${j.apellidos}` : libre;
    };

    // Jornada de liga de cada partido: el de la liga que se juega ese día y
    // en el que aparece el rival.
    const jornadaDe = (p: (typeof partidosTemporada)[number]) => {
      const k = claveEquipo(p.rival);
      const delDia = ligaPartidos.filter((l) => l.fecha === p.fecha);
      const l =
        delDia.find((x) => claveEquipo(x.local) === k || claveEquipo(x.visitante) === k) ??
        delDia.find(
          (x) =>
            claveEquipo(x.local).includes(k) ||
            claveEquipo(x.visitante).includes(k) ||
            k.includes(claveEquipo(x.local)) ||
            k.includes(claveEquipo(x.visitante)),
        );
      return l ? l.jornada : null;
    };
    const jornadaPorPartido = new Map(partidosTemporada.map((p) => [p.id, jornadaDe(p)]));

    // Asistencias, para ponerlas junto al gol del mismo minuto.
    const asistencias = new Map<string, string[]>();
    for (const e of eventosTemporada) {
      if (e.tipo !== "asistencia" || e.minuto == null) continue;
      const nombre = nombreJugador(e.jugador_id, e.nombre_libre);
      if (!nombre) continue;
      const k = `${e.partido_id}|${e.minuto}`;
      asistencias.set(k, [...(asistencias.get(k) ?? []), nombre]);
    }
    const usadas = new Map<string, number>();

    return [...eventosTemporada]
      .filter((e) => e.tipo === "gol" || e.tipo === "autogol")
      .sort((a, b) => (a.minuto ?? 999) - (b.minuto ?? 999))
      .map((e) => {
        const partido = partidoPorId.get(e.partido_id);
        let asistente: string | null = null;
        if (e.a_favor && e.tipo === "gol" && e.minuto != null) {
          const k = `${e.partido_id}|${e.minuto}`;
          const n = usadas.get(k) ?? 0;
          asistente = asistencias.get(k)?.[n] ?? null;
          usadas.set(k, n + 1);
        }
        return {
          pos_x: e.pos_x,
          pos_y: e.pos_y,
          a_favor: e.a_favor,
          tipo_gol: e.tipo_gol,
          // Subtipo concreto: córner, falta directa, penalti… (ABP) o el tipo de
          // juego asociativo; si no se registró, se enseña la categoría.
          tipologia: e.abp_tipo
            ? TIPO_ABP_LABEL[e.abp_tipo]
            : e.juego_asociativo_tipo
              ? TIPO_JUEGO_ASOCIATIVO_LABEL[e.juego_asociativo_tipo]
              : null,
          rival: rivalPorPartidoId.get(e.partido_id) ?? "Rival",
          partido_id: e.partido_id,
          fecha: partido?.fecha ?? "",
          jornada: jornadaPorPartido.get(e.partido_id) ?? null,
          amistoso: partido?.fase === "pretemporada",
          resultado:
            partido && partido.resultado_favor != null && partido.resultado_contra != null
              ? `${partido.resultado_favor}-${partido.resultado_contra}`
              : null,
          minuto: e.minuto,
          autogol: e.tipo === "autogol",
          goleador: nombreJugador(e.jugador_id, e.nombre_libre),
          asistente,
        };
      });
  }, [eventosTemporada, rivalPorPartidoId, partidosTemporada, jugadoresTodos, ligaPartidos]);

  const golesPorMinuto = useMemo(
    () =>
      eventosTemporada
        .filter((e) => e.tipo === "gol" && e.minuto != null)
        .map((e) => ({ minuto: e.minuto, a_favor: e.a_favor })),
    [eventosTemporada],
  );
  const datosIntervalos = useMemo(
    () => calcularGolesPorIntervalo(golesPorMinuto),
    [golesPorMinuto],
  );
  const hayGolesPorMinuto = useMemo(
    () => datosIntervalos.some((d) => d.Favor > 0 || d.Contra > 0),
    [datosIntervalos],
  );

  const datosAsistencia = useMemo(
    () =>
      asistenciaEquipo.map((a) => ({
        fecha: new Date(`${a.fecha}T00:00:00`).toLocaleDateString("es-ES", {
          day: "2-digit",
          month: "2-digit",
        }),
        pctAsistencia: a.pctAsistencia,
      })),
    [asistenciaEquipo],
  );

  const registrosEtiquetas = useMemo(() => {
    const etiquetasPorId = new Map(etiquetasDef.map((e) => [e.id, e.nombre]));
    const jugadoresPorId = new Map(jugadoresTodos.map((j) => [j.id, j]));
    const partidosPorId = new Map(partidosTemporada.map((p) => [p.id, p]));

    return etiquetasPartidoTodas
      .filter((r) => partidoIdsTemporada.has(r.partido_id))
      .map((r) => {
        const partido = partidosPorId.get(r.partido_id);
        const jugador = r.jugador_id ? jugadoresPorId.get(r.jugador_id) : null;
        return {
          fecha: partido?.fecha ?? "",
          rival: partido?.rival ?? "",
          etiqueta: etiquetasPorId.get(r.etiqueta_id) ?? "Etiqueta",
          jugador: jugador
            ? jugador.alias || `${jugador.nombre} ${jugador.apellidos}`
            : "Equipo",
          minuto: r.minuto,
          nota: r.notas,
        };
      });
  }, [
    etiquetasPartidoTodas,
    etiquetasDef,
    jugadoresTodos,
    partidosTemporada,
    partidoIdsTemporada,
  ]);

  if (!haSincronizado) {
    return (
      <p className="text-sm text-muted-foreground">
        {online
          ? "Cargando estadísticas..."
          : "Sin conexión — conéctate al menos una vez para poder cargar las estadísticas en este dispositivo."}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <PdfWatermark />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Estadísticas</h1>
        <div className="flex flex-wrap items-center gap-2">
          <FaseBotones value={faseSel} onChange={setFaseSel} />
          <TemporadaSelector className="print:hidden" />
          <Button
            variant="outline"
            size="icon"
            className="print:hidden"
            aria-label="Exportar a PDF"
            onClick={() => window.print()}
          >
            <Printer className="size-4" />
          </Button>
        </div>
      </div>
      <p className="hidden text-sm text-muted-foreground print:block">
        Temporada {temporadaSel}
        {faseSel !== "todas" &&
          ` · ${faseSel === "pretemporada" ? "Pretemporada (amistosos)" : "Liga"}`}
      </p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="font-heading text-3xl tabular-nums">{resumen.partidosJugados}</p>
            <p className="text-xs text-muted-foreground">Partidos jugados</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="font-heading text-3xl tabular-nums">
              {resumen.victorias}-{resumen.empates}-{resumen.derrotas}
            </p>
            <p className="text-xs text-muted-foreground">V-E-D</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="font-heading text-3xl tabular-nums text-pitch">{resumen.golesFavor}</p>
            <p className="text-xs text-muted-foreground">Goles a favor</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 text-center">
            <p className="font-heading text-3xl tabular-nums text-destructive">{resumen.golesContra}</p>
            <p className="text-xs text-muted-foreground">Goles en contra</p>
          </CardContent>
        </Card>
      </div>

      <BalanceTemporada
        temporada={temporadaSel}
        resumen={resumen}
        statsJugadores={statsJugadores}
        asistenciaEquipo={asistenciaEquipo}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Resultados por partido</CardTitle>
        </CardHeader>
        <CardContent>
          {datosResultados.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Todavía no hay partidos con resultado registrado.
            </p>
          ) : (
            <ResultadosChart datos={datosResultados} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Asistencia a entrenamientos
          </CardTitle>
        </CardHeader>
        <CardContent>
          {datosAsistencia.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Todavía no hay entrenamientos registrados.
            </p>
          ) : (
            <AsistenciaChart datos={datosAsistencia} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Top goleadores</CardTitle>
        </CardHeader>
        <CardContent>
          {goleadores.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Todavía no hay goles registrados.
            </p>
          ) : (
            <GoleadoresChart datos={goleadores} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cómo han sido los goles</CardTitle>
        </CardHeader>
        <CardContent>
          {!hayGoles ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Todavía no hay goles registrados por tipo de jugada.
            </p>
          ) : (
            <TiposGolChart datos={datosGoles} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Goles por intervalo de tiempo</CardTitle>
        </CardHeader>
        <CardContent>
          {!hayGolesPorMinuto ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Todavía no hay goles con minuto registrado.
            </p>
          ) : (
            <GolesIntervaloChart datos={datosIntervalos} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Mapa de goles</CardTitle>
        </CardHeader>
        <CardContent>
          {golesUbicacion.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Todavía no hay goles con ubicación registrada.
            </p>
          ) : (
            <MapaGoles goles={golesUbicacion} tipos={TIPOS_GOL} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Por jugador</CardTitle>
          <FaseBotones value={faseSel} onChange={setFaseSel} />
        </CardHeader>
        <CardContent>
          {statsJugadores.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No hay jugadores activos.
            </p>
          ) : (
            <JugadoresTable
              jugadores={statsJugadores}
              partidosRecientes={ultimosPartidos}
              alineaciones={alineacionesTemporada}
              convocados={convocatoriasTemporada}
              minutosTotales={partidosJugados.length * DURACION_PARTIDO_MINUTOS}
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Etiquetas</CardTitle>
        </CardHeader>
        <CardContent>
          <EtiquetasResumen
            registros={registrosEtiquetas}
            temporada={temporadaSel}
          />
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Los minutos usan los eventos &quot;Entra al campo&quot; / &quot;Sale
        del campo&quot; registrados en cada partido; si no se registra ningún
        cambio para un jugador, se asume que el titular jugó el partido
        completo ({DURACION_PARTIDO_MINUTOS} min) y el suplente no llegó a
        entrar.
      </p>
    </div>
  );
}
