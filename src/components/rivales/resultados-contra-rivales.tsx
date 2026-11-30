"use client";

// Tabla "Resultados contra cada rival": para dos equipos comparados, qué resultado ha sacado cada
// uno contra cada uno de los demás equipos de la liga, separado por campo: cada equipo tiene una
// columna "En casa" y otra "Fuera". Al pie, el total de puntos y goles contra los rivales con los
// que han jugado los dos en ese campo, para comparar lo mismo con lo mismo.

import { cn } from "@/lib/utils";
import { nombreMostrado, ordinal, type FilaContraRival, type PartidoDeEquipo, type PartidoPorJugar, type Resultado } from "@/lib/clasificacion";

const COLOR: Record<Resultado, string> = {
  V: "bg-green-600 text-white",
  E: "bg-amber-500 text-white",
  D: "bg-red-600 text-white",
};

const puntos = (r: Resultado) => (r === "V" ? 3 : r === "E" ? 1 : 0);

function Resultados({ jugados, pendientes }: { jugados: PartidoDeEquipo[]; pendientes: PartidoPorJugar[] }) {
  if (jugados.length === 0 && pendientes.length === 0) {
    return <span className="text-muted-foreground">—</span>;
  }
  return (
    <span className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
      {jugados.map((p) => (
        <span key={p.id} className="inline-flex items-center gap-1" title={`J${p.jornada}`}>
          <span className="text-xs font-semibold tabular-nums">
            {p.gf}-{p.gc}
          </span>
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
          J{p.jornada} pend.
        </span>
      ))}
    </span>
  );
}

const suma = (lista: PartidoDeEquipo[]) => ({
  pj: lista.length,
  pts: lista.reduce((s, p) => s + puntos(p.resultado), 0),
  gf: lista.reduce((s, p) => s + p.gf, 0),
  gc: lista.reduce((s, p) => s + p.gc, 0),
});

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
  const campos = [
    { clave: "casa", etiqueta: "En casa", local: true },
    { clave: "fuera", etiqueta: "Fuera", local: false },
  ] as const;

  // Totales por campo, solo con los rivales en los que los dos han jugado en ese campo.
  const totales = campos.map((c) => {
    const comparables = filas.filter(
      (f) => f.deA.some((p) => p.local === c.local) && f.deB.some((p) => p.local === c.local),
    );
    return {
      n: comparables.length,
      a: suma(comparables.flatMap((f) => f.deA.filter((p) => p.local === c.local))),
      b: suma(comparables.flatMap((f) => f.deB.filter((p) => p.local === c.local))),
    };
  });

  const hayTotales = totales.some((t) => t.n > 0);

  return (
    <div>
      <p className="mb-1 text-xs font-medium text-muted-foreground">Resultados contra cada rival, en casa y fuera</p>
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/50 text-xs text-muted-foreground">
              <th rowSpan={2} className="border-b p-1.5 text-left align-bottom font-medium">
                Rival
              </th>
              <th colSpan={2} className="border-l p-1.5 text-center font-semibold text-foreground">
                {nombreA}
              </th>
              <th colSpan={2} className="border-l p-1.5 text-center font-semibold text-foreground">
                {nombreB}
              </th>
            </tr>
            <tr className="border-b bg-muted/50 text-[11px] text-muted-foreground">
              {[0, 1].flatMap((i) =>
                campos.map((c, k) => (
                  <th key={`${i}-${c.clave}`} className={cn("p-1 text-center font-medium", k === 0 && "border-l")}>
                    {c.etiqueta}
                  </th>
                )),
              )}
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.rival} className="border-b last:border-b-0">
                <td className="p-1.5">
                  <span className="font-medium">{nombreMostrado(f.rival)}</span>
                  <span className="ml-1 text-[11px] text-muted-foreground">({ordinal(f.posicion)})</span>
                </td>
                {([f.deA, f.deB] as const).flatMap((jugadosEquipo, i) =>
                  campos.map((c, k) => {
                    const propios = jugadosEquipo.filter((p) => p.local === c.local);
                    const otros = (i === 0 ? f.deB : f.deA).filter((p) => p.local === c.local);
                    const pend = (i === 0 ? f.pendA : f.pendB).filter((p) => p.local === c.local);
                    const mio = ppp(propios);
                    const suyo = ppp(otros);
                    const mejor = mio != null && suyo != null && mio > suyo;
                    return (
                      <td
                        key={`${i}-${c.clave}`}
                        className={cn(
                          "p-1.5 text-center",
                          k === 0 && "border-l",
                          mejor && "bg-green-50 dark:bg-green-950/30",
                        )}
                      >
                        <Resultados jugados={propios} pendientes={pend} />
                      </td>
                    );
                  }),
                )}
              </tr>
            ))}
          </tbody>
          {hayTotales && (
            <tfoot>
              <tr className="border-t-2 bg-muted/40 text-xs font-semibold">
                <td className="p-1.5">Total (rivales con partido de los dos en ese campo)</td>
                {[0, 1].flatMap((i) =>
                  campos.map((c, k) => {
                    const t = totales[k];
                    const s = i === 0 ? t.a : t.b;
                    return (
                      <td key={`${i}-${c.clave}`} className={cn("p-1.5 text-center tabular-nums", k === 0 && "border-l")}>
                        {t.n > 0 ? (
                          <>
                            {s.pts} pts · {s.gf}-{s.gc}
                            <span className="block font-normal text-muted-foreground">({t.n} PJ)</span>
                          </>
                        ) : (
                          <span className="font-normal text-muted-foreground">—</span>
                        )}
                      </td>
                    );
                  }),
                )}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      <p className="mt-1 text-[11px] text-muted-foreground">
        En verde claro, quien mejor puntúa contra ese rival en ese campo. &quot;pend.&quot; = todavía no se ha jugado
        (con la jornada).
      </p>
    </div>
  );
}
