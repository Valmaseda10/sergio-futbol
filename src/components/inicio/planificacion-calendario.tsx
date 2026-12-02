"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { CalendarDays, Dumbbell, StickyNote, Trophy } from "lucide-react";
import { guardarPlanificacionDiaLocal } from "@/app/(app)/inicio/local-actions";
import { localDb, type LocalJugador } from "@/lib/db/local-db";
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
    ausentes: string[];
  };
  jugadores: LocalJugador[];
  lesionados: Set<string>;
  partidosDelDia: { id: string; rival: string }[];
  entrenamientoId: string | null;
  onClose: () => void;
}) {
  const [entrena, setEntrena] = useState(inicial.entrena);
  const [hora, setHora] = useState(inicial.hora);
  const [nota, setNota] = useState(inicial.nota);
  const [ausentes, setAusentes] = useState<Set<string>>(
    new Set(inicial.ausentes),
  );
  const [guardando, setGuardando] = useState(false);

  function toggleAusente(id: string, marcado: boolean) {
    setAusentes((prev) => {
      const next = new Set(prev);
      if (marcado) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function handleGuardar() {
    setGuardando(true);
    const result = await guardarPlanificacionDiaLocal({
      fecha,
      entrena,
      hora: entrena && hora ? hora : null,
      nota,
      ausentes: [...ausentes],
    });
    setGuardando(false);
    if ("error" in result) {
      toast.error(result.error);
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
          <ul className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            {jugadores.map((j) => (
              <li key={j.id}>
                <label className="flex min-h-9 cursor-pointer items-center gap-2 py-1 text-sm">
                  <Checkbox
                    checked={ausentes.has(j.id)}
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
              </li>
            ))}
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
    const m = new Map<string, { id: string; rival: string }[]>();
    for (const p of partidos) {
      m.set(p.fecha, [...(m.get(p.fecha) ?? []), { id: p.id, rival: p.rival }]);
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

  const diasConContenido = dias.filter((f) => {
    const p = planPorFecha.get(f);
    return p && (p.entrena || p.nota || p.ausentes.length > 0);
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
              const hayPartido = (partidosPorFecha.get(fecha) ?? []).length > 0;
              const nAusentes = p?.ausentes.length ?? 0;
              return (
                <button
                  key={fecha}
                  type="button"
                  onClick={() => setSeleccionado(fecha)}
                  aria-label={`${fechaLarga(fecha)}${p?.entrena ? ", hay entrenamiento" : ""}${nAusentes > 0 ? `, faltan ${nAusentes}` : ""}`}
                  className={cn(
                    "flex min-h-[3.75rem] flex-col items-start gap-0.5 rounded-md border p-1 text-left text-xs transition-colors hover:bg-accent",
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
                  <span className="mt-auto flex items-center gap-1">
                    {hayPartido && <Trophy className="size-3 text-gold" />}
                    {p?.nota && (
                      <StickyNote className="size-3 text-muted-foreground" />
                    )}
                    {nAusentes > 0 && (
                      <span className="rounded bg-destructive/15 px-1 text-[10px] font-semibold leading-4 text-destructive">
                        −{nAusentes}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {diasConContenido.length > 0 && (
          <ul className="space-y-2 border-t pt-3">
            {diasConContenido.map((fecha) => {
              const p = planPorFecha.get(fecha)!;
              const nombres = p.ausentes
                .map((id) => jugadoresPorId.get(id))
                .filter((j): j is LocalJugador => !!j)
                .map(nombreCorto);
              return (
                <li key={fecha}>
                  <button
                    type="button"
                    onClick={() => setSeleccionado(fecha)}
                    className="w-full text-left text-sm hover:opacity-80"
                  >
                    <span className="font-medium">{fechaCorta(fecha)}</span>
                    <span className="text-muted-foreground">
                      {p.entrena
                        ? ` · Entrenamiento${p.hora ? ` ${p.hora.slice(0, 5)}` : ""}`
                        : " · Sin entreno"}
                    </span>
                    {nombres.length > 0 && (
                      <span className="block text-xs text-destructive">
                        Faltan: {nombres.join(", ")}
                      </span>
                    )}
                    {p.nota && (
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
                ausentes: planSel?.ausentes ?? [],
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
