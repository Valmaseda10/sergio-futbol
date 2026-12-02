-- Planificación por días: calendario de Inicio para marcar qué días se entrena,
-- a qué hora, qué jugadores faltan y una nota libre (p. ej. el parón de Navidad).
-- Una fila por fecha; compartida entre admin y staff.
create table public.planificacion_dias (
  id uuid primary key default gen_random_uuid(),
  fecha date not null unique,
  entrena boolean not null default false,
  hora time,
  nota text,
  ausentes uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.planificacion_dias enable row level security;
create policy "planificacion_dias_staff_admin_all" on public.planificacion_dias
  for all using (public.is_staff_or_admin()) with check (public.is_staff_or_admin());
