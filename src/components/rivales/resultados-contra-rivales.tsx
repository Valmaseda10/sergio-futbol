"use client";

// Tabla "Resultados contra cada rival": para dos equipos comparados, qué resultado ha sacado cada
// uno contra cada uno de los demás equipos de la liga. El marcador va en el orden del partido
// (local–visitante): si el equipo ganó fuera sale 0-1, y la V/E/D dice cómo le fue al equipo.

import { cn } from "@/lib/utils";
import { nombreMostrado, ordinal, type FilaContraRival, type PartidoDeEquipo, type PartidoPorJugar, type Resultado } from "@/lib/clasificacion";

const COLOR: Record<Resultado, string> = {
  V: "bg-green-600 text-white",
  E: "bg-amber-500 text-white",
  D: "bg-red-600 text-white",
};

const puntos = (r: Resultado) => (r === "V" ? 3 : r === "E" ? 1 : 0);

/** Marcador como en el acta: primero los goles del local. */
const marcador = (p: PartidoDeEquipo) => (p.local ? `${p.gf}-${p.gc}` : `${p.gc}-${p.gf}`);

function Resultados({ jugados, pendientes }: { jugados: PartidoDeEquipo[]; pendientes: PartidoPorJugar[] }) {
  if (jugados.length === 0 && pendientes.length === 0) {
    return <span className="text-muted-foreground">—</span>;
  }
  return (
    <span className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5">
      {jugados.map((p) => (
        <span key={p.id} className="inline-flex items-center gap-1" title={`J${p.jornada}`}>
          <span className="text-[10px] text-muted-foreground">{p.local ? "vs" : "@"}</span>
          <span className="text-xs font-semibold tabular-nums">{marcador(p)}</span>
          <span
            className={cn(
              "inline-flex size-4 items-center justify-center rounded text-[10px] font-bold",
              COLOR[p.resultado],
            )}
          >
            {p.resultado}
          </span>
        </span>
      ))}
      {pendientes.map((p) => (
        <span key={p.id} className="text-[11px] text-muted-foreground">
          {p.local ? "vs" : "@"} J{p.jornada} pend.
        </span>
      ))}
    </span>
  );
}

// Media de puntos de una lista de partidos (null si no hay ninguno jugado).
const ppp = (l: PartidoDeEquipo[]) => (l.length === 0 ? null : l.reduce((s, p) => s + puntos(p.resultado), 0) / l.length);

export function ResultadosContraRivales({
  filas,
  nombreA,
  nombreB,
}: {
  filas: FilaContraRival[];
  nombreA: string;
  nombreB: string;
}) {
  // Totales solo con los rivales que han jugado los dos: así se compara lo mismo con lo mismo.
  const comparables = filas.filter((f) => f.deA.length > 0 && f.deB.length > 0);
  const suma = (lista: PartidoDeEquipo[]) => ({
    pj: lista.length,
    pts: lista.reduce((s, p) => s + puntos(p.resultado), 0),
    gf: lista.reduce((s, p) => s + p.gf, 0),
    gc: lista.reduce((s, p) => s + p.gc, 0),
  });
  const totA = suma(comparables.flatMap((f) => f.deA));
  const totB = suma(comparables.flatMap((f) => f.deB));

  return (
    <div>
      <p className="mb-1 text-xs font-medium text-muted-foreground">Resultados contra cada rival</p>
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50 text-xs text-muted-foreground">
              <th className="p-1.5 text-left font-medium">Rival</th>
              <th className="p-1.5 text-center font-medium">{nombreA}</th>
              <th className="border-l p-1.5 text-center font-medium">{nombreB}</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => {
              const a = ppp(f.deA);
              const b = ppp(f.deB);
              const mejorA = a != null && b != null && a > b;
              const mejorB = a != null && b != null && b > a;
              return (
                <tr key={f.rival} className="border-b last:border-b-0">
                  <td className="p-1.5">
                    <span className="font-medium">{nombreMostrado(f.rival)}</span>
                    <span className="ml-1 text-[11px] text-muted-foreground">({ordinal(f.posicion)})</span>
                  </td>
                  <td className={cn("p-1.5 text-center", mejorA && "bg-green-50 dark:bg-green-950/30")}>
                    <Resultados jugados={f.deA} pendientes={f.pendA} />
                  </td>
                  <td className={cn("border-l p-1.5 text-center", mejorB && "bg-green-50 dark:bg-green-950/30")}>
                    <Resultados jugados={f.deB} pendientes={f.pendB} />
                  </td>
                </tr>
              );
            })}
          </tbody>
          {comparables.length > 0 && (
            <tfoot>
              <tr className="border-t-2 bg-muted/40 text-xs font-semibold">
                <td className="p-1.5">Total contra los {comparables.length} que han jugado los dos</td>
                {[totA, totB].map((t, i) => (
                  <td key={i} className={cn("p-1.5 text-center tabular-nums", i === 1 && "border-l")}>
                    {t.pts} pts
                    <span className="block font-normal text-muted-foreground">
                      {t.gf} goles a favor · {t.gc} en contra ({t.pj} PJ)
                    </span>
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      <p className="mt-1 text-[11px] text-muted-foreground">
        <span className="font-medium">vs</span> jugó en casa, <span className="font-medium">@</span> fuera. El
        marcador va como en el acta (local–visitante), y la V/E/D es del equipo: un 0-1 con V es una victoria fuera.
        En verde claro, quien mejor puntúa contra ese rival. &quot;pend.&quot; = aún sin jugar (con la jornada).
      </p>
    </div>
  );
}
