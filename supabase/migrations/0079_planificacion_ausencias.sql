-- Ausencias de jugadores en el calendario de planificación de Inicio: un tramo
-- de fechas (desde-hasta) por jugador, en vez de marcarlo día a día. Sustituye
-- a planificacion_dias.ausentes, que deja de usarse.
create table public.planificacion_ausencias (
  id uuid primary key default gen_random_uuid(),
  jugador_id uuid not null references public.jugadores(id) on delete cascade,
  fecha_inicio date not null,
  fecha_fin date not null,
  created_at timestamptz not null default now(),
  check (fecha_fin >= fecha_inicio)
);

alter table public.planificacion_ausencias enable row level security;
create policy "planificacion_ausencias_staff_admin_all" on public.planificacion_ausencias
  for all using (public.is_staff_or_admin()) with check (public.is_staff_or_admin());

alter table public.planificacion_dias drop column ausentes;
