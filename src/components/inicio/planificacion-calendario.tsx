"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { CalendarDays, Dumbbell, StickyNote, Trophy } from "lucide-react";
import {
  guardarAusenciasDiaLocal,
  guardarPlanificacionDiaLocal,
} from "@/app/(app)/inicio/local-actions";
import {
  localDb,
  type LocalJugador,
  type LocalPlanificacionAusencia,
} from "@/lib/db/local-db";
import { capitalizarPrimera } from "@/lib/date";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Periodo que se está planificando: del lunes 14 de diciembre de 2026 al
// domingo 17 de enero de 2027 (5 semanas naturales).
const PLAN_INICIO = "2026-12-14";
const PLAN_FIN = "2027-01-17";

const CABECERA_DIAS = [
  { corto: "Lun", largo: "Lunes" },
  { corto: "Mar", largo: "Martes" },
  { corto: "Mié", largo: "Miércoles" },
  { corto: "Jue", largo: "Jueves" },
  { corto: "Vie", largo: "Viernes" },
  { corto: "Sáb", largo: "Sábado" },
  { corto: "Dom", largo: "Domingo" },
];

function sumarDias(fechaISO: string, dias: number) {
  const d = new Date(`${fechaISO}T00:00:00`);
  d.setDate(d.getDate() + dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function diasDelPlan() {
  const dias: string[] = [];
  for (let f = PLAN_INICIO; f <= PLAN_FIN; f = sumarDias(f, 1)) dias.push(f);
  return dias;
}

function fechaLarga(fecha: string) {
  return capitalizarPrimera(
    new Date(`${fecha}T00:00:00`).toLocaleDateString("es-ES", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }),
  );
}

function fechaCorta(fecha: string) {
  return capitalizarPrimera(
    new Date(`${fecha}T00:00:00`).toLocaleDateString("es-ES", {
      weekday: "short",
      day: "numeric",
      month: "short",
    }),
  ).replace(".", "");
}

function nombreCorto(j: LocalJugador) {
  const apellido = j.apellidos.trim().split(" ")[0] ?? "";
  return `${j.nombre} ${apellido}`.trim();
}

interface PartidoDia {
  id: string;
  rival: string;
  local: boolean;
}

function fechaMuyCorta(fecha: string) {
  return new Date(`${fecha}T00:00:00`)
    .toLocaleDateString("es-ES", { day: "numeric", month: "short" })
    .replace(".", "");
}

function DiaEditor({
  fecha,
  inicial,
  jugadores,
  lesionados,
  partidosDelDia,
  entrenamientoId,
  onClose,
}: {
  fecha: string;
  inicial: {
    entrena: boolean;
    hora: string;
    nota: string;
    /** Jugadores que faltan ese día y hasta qué fecha (incluida). */
    ausentes: { jugador_id: string; hasta: string }[];
  };
  jugadores: LocalJugador[];
  lesionados: Set<string>;
  partidosDelDia: PartidoDia[];
  entrenamientoId: string | null;
  onClose: () => void;
}) {
  const [entrena, setEntrena] = useState(inicial.entrena);
  const [hora, setHora] = useState(inicial.hora);
  const [nota, setNota] = useState(inicial.nota);
  const [ausentes, setAusentes] = useState<Map<string, string>>(
    new Map(inicial.ausentes.map((a) => [a.jugador_id, a.hasta])),
  );
  const [guardando, setGuardando] = useState(false);

  function toggleAusente(id: string, marcado: boolean) {
    setAusentes((prev) => {
      const next = new Map(prev);
      if (marcado) next.set(id, fecha);
      else next.delete(id);
      return next;
    });
  }

  function cambiarHasta(id: string, hasta: string) {
    setAusentes((prev) => new Map(prev).set(id, hasta || fecha));
  }

  async function handleGuardar() {
    setGuardando(true);
    const result = await guardarPlanificacionDiaLocal({
      fecha,
      entrena,
      hora: entrena && hora ? hora : null,
      nota,
    });
    const resultAus = await guardarAusenciasDiaLocal({
      fecha,
      ausencias: [...ausentes].map(([jugador_id, hasta]) => ({
        jugador_id,
        hasta,
      })),
    });
    setGuardando(false);
    const error = "error" in result ? result.error : "error" in resultAus ? resultAus.error : null;
    if (error) {
      toast.error(error);
      return;
    }
    onClose();
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{fechaLarga(fecha)}</DialogTitle>
        <DialogDescription>
          Marca si se entrena, quién falta y apunta lo que necesites.
        </DialogDescription>
      </DialogHeader>

      <div className="max-h-[60vh] space-y-4 overflow-x-hidden overflow-y-auto pr-1">
        {partidosDelDia.length > 0 && (
          <div className="space-y-1">
            {partidosDelDia.map((p) => (
              <Link
                key={p.id}
                href={`/partidos/${p.id}`}
                className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              >
                <Trophy className="size-3.5" />
                Partido vs {p.rival}
              </Link>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="plan-entrena" className="text-sm">
            Hay entrenamiento
          </Label>
          <Switch
            id="plan-entrena"
            checked={entrena}
            onCheckedChange={setEntrena}
          />
        </div>

        {entrena && (
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <Label htmlFor="plan-hora" className="shrink-0 text-sm">
                Hora
              </Label>
              <Input
                id="plan-hora"
                type="time"
                value={hora}
                onChange={(e) => setHora(e.target.value)}
                className="w-32"
              />
            </div>
            {entrenamientoId && (
              <Link
                href={`/entrenamientos/${entrenamientoId}`}
                className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              >
                <Dumbbell className="size-3.5" />
                Ver la sesión de ese día
              </Link>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="plan-nota" className="text-sm">
            Nota
          </Label>
          <Textarea
            id="plan-nota"
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            placeholder="Ej.: Navidad, entrenamiento a las 11:00, campo cubierto..."
            rows={3}
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-sm">
            Jugadores que faltan
            {ausentes.size > 0 && (
              <span className="ml-1.5 font-normal text-muted-foreground">
                ({ausentes.size})
              </span>
            )}
          </Label>
          <p className="text-xs text-muted-foreground">
            Marca al jugador y elige hasta qué día no estará disponible
            (incluido).
          </p>
          <ul className="space-y-0.5">
            {jugadores.map((j) => {
              const hasta = ausentes.get(j.id);
              return (
                <li key={j.id} className="flex items-center gap-2">
                  <label className="flex min-h-9 min-w-0 flex-1 cursor-pointer items-center gap-2 py-1 text-sm">
                    <Checkbox
                      checked={hasta !== undefined}
                      onCheckedChange={(v) => toggleAusente(j.id, v === true)}
                    />
                    <span className="truncate">
                      {j.dorsal != null ? `${j.dorsal} · ` : ""}
                      {nombreCorto(j)}
                    </span>
                    {lesionados.has(j.id) && (
                      <span className="shrink-0 text-xs text-destructive">
                        lesionado
                      </span>
                    )}
                  </label>
                  {hasta !== undefined && (
                    <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                      hasta
                      <Input
                        type="date"
                        value={hasta}
                        min={fecha}
                        onChange={(e) => cambiarHasta(j.id, e.target.value)}
                        aria-label={`${nombreCorto(j)} no disponible hasta`}
                        className="h-8 w-36 px-2 text-xs"
                      />
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="button" onClick={handleGuardar} disabled={guardando}>
          Guardar
        </Button>
      </DialogFooter>
    </>
  );
}

export function PlanificacionCalendario() {
  const planes = useLiveQuery(() => localDb.planificacion_dias.toArray(), [], []);
  const jugadores = useLiveQuery(
    () =>
      localDb.jugadores
        .filter((j) => j.activo)
        .toArray()
        .then((rows) =>
          rows.sort((a, b) => (a.dorsal ?? 99) - (b.dorsal ?? 99)),
        ),
    [],
    [],
  );
  const ausencias = useLiveQuery(
    () =>
      localDb.planificacion_ausencias
        .filter((a) => a.fecha_inicio <= PLAN_FIN && a.fecha_fin >= PLAN_INICIO)
        .toArray(),
    [],
    [] as LocalPlanificacionAusencia[],
  );
  const partidos = useLiveQuery(
    () =>
      localDb.partidos
        .where("fecha")
        .between(PLAN_INICIO, PLAN_FIN, true, true)
        .toArray(),
    [],
    [],
  );
  const entrenamientos = useLiveQuery(
    () =>
      localDb.entrenamientos
        .where("fecha")
        .between(PLAN_INICIO, PLAN_FIN, true, true)
        .toArray(),
    [],
    [],
  );
  const lesiones = useLiveQuery(
    () => localDb.lesiones.filter((l) => l.fecha_alta_real == null).toArray(),
    [],
    [],
  );

  const [seleccionado, setSeleccionado] = useState<string | null>(null);

  const dias = useMemo(() => diasDelPlan(), []);
  const planPorFecha = useMemo(
    () => new Map(planes.map((p) => [p.fecha, p])),
    [planes],
  );
  const jugadoresPorId = useMemo(
    () => new Map(jugadores.map((j) => [j.id, j])),
    [jugadores],
  );
  const partidosPorFecha = useMemo(() => {
    const m = new Map<string, PartidoDia[]>();
    for (const p of partidos) {
      m.set(p.fecha, [
        ...(m.get(p.fecha) ?? []),
        { id: p.id, rival: p.rival, local: p.local_visitante === "local" },
      ]);
    }
    return m;
  }, [partidos]);
  const entrenamientoPorFecha = useMemo(
    () => new Map(entrenamientos.map((e) => [e.fecha, e.id])),
    [entrenamientos],
  );
  const lesionados = useMemo(
    () => new Set(lesiones.map((l) => l.jugador_id)),
    [lesiones],
  );

  // Nombre con el que sale cada jugador en las casillas: solo el nombre de
  // pila, salvo que haya dos con el mismo (entonces lleva la inicial del apellido).
  const nombreCasilla = useMemo(() => {
    const repetidos = new Map<string, number>();
    for (const j of jugadores) {
      repetidos.set(j.nombre, (repetidos.get(j.nombre) ?? 0) + 1);
    }
    return (j: LocalJugador) =>
      (repetidos.get(j.nombre) ?? 0) > 1
        ? `${j.nombre} ${j.apellidos.trim().charAt(0)}.`
        : j.nombre;
  }, [jugadores]);

  // Quién falta cada día del calendario (una ausencia cubre todos los días de su tramo).
  const ausentesPorFecha = useMemo(() => {
    const m = new Map<string, LocalJugador[]>();
    for (const f of dias) {
      const lista: LocalJugador[] = [];
      const vistos = new Set<string>();
      for (const a of ausencias) {
        if (a.fecha_inicio > f || a.fecha_fin < f || vistos.has(a.jugador_id)) continue;
        const j = jugadoresPorId.get(a.jugador_id);
        if (!j) continue;
        vistos.add(a.jugador_id);
        lista.push(j);
      }
      if (lista.length > 0) m.set(f, lista);
    }
    return m;
  }, [dias, ausencias, jugadoresPorId]);

  const ausenciasOrdenadas = useMemo(
    () =>
      ausencias
        .filter((a) => jugadoresPorId.has(a.jugador_id))
        .sort(
          (a, b) =>
            a.fecha_inicio.localeCompare(b.fecha_inicio) ||
            a.fecha_fin.localeCompare(b.fecha_fin),
        ),
    [ausencias, jugadoresPorId],
  );

  const diasConContenido = dias.filter((f) => {
    const p = planPorFecha.get(f);
    return (p && (p.entrena || p.nota)) || partidosPorFecha.has(f);
  });
  const totalEntrenos = dias.filter((f) => planPorFecha.get(f)?.entrena).length;

  const planSel = seleccionado ? planPorFecha.get(seleccionado) : undefined;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarDays className="size-4" />
          Planificación 14 dic – 17 ene
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-xs text-muted-foreground">
          Toca un día para marcar si se entrena, a qué hora, quién falta y
          añadir una nota.
          {totalEntrenos > 0 &&
            ` ${totalEntrenos} entrenamiento${totalEntrenos === 1 ? "" : "s"} marcado${totalEntrenos === 1 ? "" : "s"}.`}
        </p>

        <div>
          <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-foreground">
            {CABECERA_DIAS.map((d) => (
              <span key={d.corto}>
                <span className="sm:hidden">{d.corto}</span>
                <span className="hidden sm:inline">{d.largo}</span>
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {dias.map((fecha) => {
              const p = planPorFecha.get(fecha);
              const d = new Date(`${fecha}T00:00:00`);
              const diaMes = d.getDate();
              const primeroDeMes = diaMes === 1 || fecha === PLAN_INICIO;
              const partidosDia = partidosPorFecha.get(fecha) ?? [];
              const ausentesDia = ausentesPorFecha.get(fecha) ?? [];
              const nAusentes = ausentesDia.length;
              return (
                <button
                  key={fecha}
                  type="button"
                  onClick={() => setSeleccionado(fecha)}
                  aria-label={`${fechaLarga(fecha)}${p?.entrena ? ", hay entrenamiento" : ""}${nAusentes > 0 ? `, faltan ${ausentesDia.map(nombreCasilla).join(", ")}` : ""}`}
                  className={cn(
                    "flex min-h-[4.5rem] flex-col items-start gap-0.5 rounded-md border p-1 text-left text-xs transition-colors hover:bg-accent",
                    p?.entrena
                      ? "border-pitch bg-pitch/15"
                      : "border-border bg-card",
                  )}
                >
                  <span className="flex w-full items-baseline justify-between">
                    <span className="text-sm font-semibold leading-none">
                      {diaMes}
                    </span>
                    {primeroDeMes && (
                      <span className="text-[10px] uppercase leading-none text-muted-foreground">
                        {d
                          .toLocaleDateString("es-ES", { month: "short" })
                          .replace(".", "")}
                      </span>
                    )}
                  </span>
                  {p?.entrena && (
                    <span className="flex flex-col text-[9px] font-medium leading-tight text-pitch sm:text-[10px]">
                      <span>
                        <span className="sm:hidden">Entren.</span>
                        <span className="hidden sm:inline">Entrenamiento</span>
                      </span>
                      {p.hora && <span>{p.hora.slice(0, 5)}</span>}
                    </span>
                  )}
                  {nAusentes > 0 && (
                    <span className="flex w-full flex-col text-[9px] font-medium leading-tight text-destructive sm:text-[10px]">
                      {ausentesDia.slice(0, 4).map((j) => (
                        <span key={j.id} className="[overflow-wrap:anywhere]">
                          {nombreCasilla(j)}
                        </span>
                      ))}
                      {nAusentes > 4 && <span>+{nAusentes - 4} más</span>}
                    </span>
                  )}
                  {partidosDia.map((pd) => (
                    <span
                      key={pd.id}
                      className="flex w-full flex-col text-[9px] font-semibold leading-tight text-amber-700 dark:text-amber-400 sm:text-[10px]"
                    >
                      <span className="flex items-center gap-0.5">
                        <Trophy className="size-3 shrink-0" />
                        Partido
                      </span>
                      <span className="[overflow-wrap:anywhere]">
                        {pd.local ? "vs" : "@"} {pd.rival}
                      </span>
                    </span>
                  ))}
                  {p?.nota && (
                    <span className="mt-auto">
                      <StickyNote className="size-3 text-muted-foreground" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {ausenciasOrdenadas.length > 0 && (
          <div className="space-y-2 border-t pt-3">
            <p className="text-xs font-medium text-muted-foreground">
              Jugadores que faltan
            </p>
            <ul className="space-y-1.5">
              {ausenciasOrdenadas.map((a) => {
                const j = jugadoresPorId.get(a.jugador_id)!;
                const abrirEn = a.fecha_inicio < PLAN_INICIO ? PLAN_INICIO : a.fecha_inicio;
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => setSeleccionado(abrirEn)}
                      className="w-full text-left text-sm hover:opacity-80"
                    >
                      <span className="font-medium">{nombreCorto(j)}</span>
                      <span className="text-destructive">
                        {a.fecha_inicio === a.fecha_fin
                          ? ` · ${fechaMuyCorta(a.fecha_inicio)}`
                          : ` · del ${fechaMuyCorta(a.fecha_inicio)} al ${fechaMuyCorta(a.fecha_fin)}`}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {diasConContenido.length > 0 && (
          <ul className="space-y-2 border-t pt-3">
            {diasConContenido.map((fecha) => {
              const p = planPorFecha.get(fecha);
              const partidosDia = partidosPorFecha.get(fecha) ?? [];
              return (
                <li key={fecha}>
                  <button
                    type="button"
                    onClick={() => setSeleccionado(fecha)}
                    className="w-full text-left text-sm hover:opacity-80"
                  >
                    <span className="font-medium">{fechaCorta(fecha)}</span>
                    {(p?.entrena || partidosDia.length === 0) && (
                      <span className="text-muted-foreground">
                        {p?.entrena
                          ? ` · Entrenamiento${p.hora ? ` ${p.hora.slice(0, 5)}` : ""}`
                          : " · Sin entreno"}
                      </span>
                    )}
                    {partidosDia.map((pd) => (
                      <span key={pd.id} className="font-medium text-amber-700 dark:text-amber-400">
                        {` · Partido ${pd.local ? "vs" : "@"} ${pd.rival}`}
                      </span>
                    ))}
                    {p?.nota && (
                      <span className="block text-xs text-muted-foreground">
                        {p.nota}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>

      <Dialog
        open={seleccionado !== null}
        onOpenChange={(abierto) => {
          if (!abierto) setSeleccionado(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          {seleccionado && (
            <DiaEditor
              key={seleccionado}
              fecha={seleccionado}
              inicial={{
                entrena: planSel?.entrena ?? false,
                hora: planSel?.hora ? planSel.hora.slice(0, 5) : "",
                nota: planSel?.nota ?? "",
                ausentes: ausencias
                  .filter(
                    (a) =>
                      a.fecha_inicio <= seleccionado &&
                      a.fecha_fin >= seleccionado,
                  )
                  .map((a) => ({ jugador_id: a.jugador_id, hasta: a.fecha_fin })),
              }}
              jugadores={jugadores}
              lesionados={lesionados}
              partidosDelDia={partidosPorFecha.get(seleccionado) ?? []}
              entrenamientoId={entrenamientoPorFecha.get(seleccionado) ?? null}
              onClose={() => setSeleccionado(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
