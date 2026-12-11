"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ChevronLeft } from "lucide-react";
import { localDb } from "@/lib/db/local-db";
import { ConvocatoriaList } from "@/components/partidos/convocatoria-list";

export default function ConvocatoriaPage() {
  const { id } = useParams<{ id: string }>();

  const partido = useLiveQuery(
    async () => (await localDb.partidos.get(id)) ?? null,
    [id],
  );
  // Plantilla activa + los invitados que ya están convocados en este partido
  // (jugadores inactivos añadidos escribiendo su nombre).
  const jugadores = useLiveQuery(
    async () => {
      const idsConvocados = new Set(
        (await localDb.convocatorias.where("partido_id").equals(id).toArray()).map(
          (c) => c.jugador_id,
        ),
      );
      return localDb.jugadores
        .filter((j) => j.activo || idsConvocados.has(j.id))
        .toArray()
        .then((rows) =>
          rows.sort((a, b) => {
            if (a.dorsal == null && b.dorsal != null) return 1;
            if (a.dorsal != null && b.dorsal == null) return -1;
            if (a.dorsal != null && b.dorsal != null && a.dorsal !== b.dorsal) {
              return a.dorsal - b.dorsal;
            }
            return a.apellidos.localeCompare(b.apellidos);
          }),
        );
    },
    [id],
    [],
  );
  const jugadoresParaLista = useMemo(
    () => jugadores.map(({ foto_url, ...j }) => ({ ...j, foto_url })),
    [jugadores],
  );

  if (partido === undefined) {
    return <p className="text-sm text-muted-foreground">Cargando...</p>;
  }

  if (partido === null) {
    return <p className="text-sm text-muted-foreground">Partido no encontrado.</p>;
  }

  return (
    <div className="space-y-4">
      <Link
        href={`/partidos/${id}`}
        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="size-4" />
        Volver al partido
      </Link>
      <h1 className="text-2xl font-semibold">Convocatoria vs {partido.rival}</h1>
      <ConvocatoriaList
        partidoId={id}
        partido={{
          rival: partido.rival,
          fecha: partido.fecha,
          hora: partido.hora,
          lugar: partido.lugar,
        }}
        jugadores={jugadoresParaLista}
      />
    </div>
  );
}
