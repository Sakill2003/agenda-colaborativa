-- Ejecuta este script en el SQL Editor de tu proyecto en Supabase

-- 1. Tabla de eventos/tareas de la agenda
create table if not exists public.agenda_events (
  id uuid primary key default gen_random_uuid(),
  room_id text not null default 'general',
  title text not null,
  description text not null default '',
  date text not null,
  start_time text not null default '09:00',
  end_time text not null default '10:00',
  category text not null default 'reunion',
  priority text not null default 'media',
  status text not null default 'pendiente',
  modality text not null default 'presencial',
  assignees jsonb not null default '[]'::jsonb,
  checklist jsonb not null default '[]'::jsonb,
  created_by text not null default 'Colaborador',
  updated_by text not null default 'Colaborador',
  updated_at timestamptz not null default now(),
  version integer not null default 1
);

alter table public.agenda_events
  add column if not exists modality text not null default 'presencial';

create index if not exists idx_agenda_events_room_date
  on public.agenda_events (room_id, date);

-- 2. Tabla de historial de actividad en vivo
create table if not exists public.agenda_activity (
  id uuid primary key default gen_random_uuid(),
  room_id text not null default 'general',
  user_name text not null,
  user_color text not null,
  action text not null,
  target_title text not null,
  timestamp timestamptz not null default now()
);

create index if not exists idx_agenda_activity_room_ts
  on public.agenda_activity (room_id, timestamp desc);

-- 3. Habilitar Realtime (incluyendo DELETE completos)
alter table public.agenda_events replica identity full;
alter table public.agenda_activity replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.agenda_events;
exception when duplicate_object then
  null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.agenda_activity;
exception when duplicate_object then
  null;
end $$;

-- 4. Políticas RLS para acceso colaborativo por sala sin login obligatorio
alter table public.agenda_events enable row level security;
alter table public.agenda_activity enable row level security;

drop policy if exists "Acceso colaborativo eventos" on public.agenda_events;
create policy "Acceso colaborativo eventos"
  on public.agenda_events
  for all
  using (true)
  with check (true);

drop policy if exists "Acceso colaborativo actividad" on public.agenda_activity;
create policy "Acceso colaborativo actividad"
  on public.agenda_activity
  for all
  using (true)
  with check (true);

-- 5. Tabla de salas privadas (opcional por sala)
create table if not exists public.agenda_rooms (
  room_id text primary key,
  is_private boolean not null default false,
  pass_code text not null default '',
  created_at timestamptz not null default now()
);

alter table public.agenda_rooms enable row level security;

drop policy if exists "Acceso salas" on public.agenda_rooms;
create policy "Acceso salas"
  on public.agenda_rooms
  for all
  using (true)
  with check (true);

-- 5. Evento inicial de ejemplo en la sala 'general'
insert into public.agenda_events (room_id, title, description, date, start_time, end_time, category, priority, status, assignees, created_by, updated_by)
values (
  'general',
  'Reunión de bienvenida del equipo',
  'Agenda colaborativa lista en tiempo real. Edita o arrastra este evento para probar.',
  to_char(current_date, 'YYYY-MM-DD'),
  '09:30',
  '10:30',
  'reunion',
  'alta',
  'pendiente',
  '["Equipo"]'::jsonb,
  'Sistema',
  'Sistema'
);

-- 6. Predeterminar Sala plena todos los martes y jueves de 2027 a las 10:00 a.m.
insert into public.agenda_events (
  room_id, title, description, date, start_time, end_time,
  category, priority, status, modality, assignees, created_by, updated_by
)
select
  'general',
  'Sala plena',
  'Sesión ordinaria de Sala Plena',
  to_char(d, 'YYYY-MM-DD'),
  '10:00',
  '12:00',
  'sala_plena',
  'alta',
  'pendiente',
  'presencial',
  '["Presidencia"]'::jsonb,
  'Sistema',
  'Sistema'
from generate_series('2027-01-01'::date, '2027-12-31'::date, '1 day'::interval) as d
where extract(dow from d) in (2, 4)
  and to_char(d, 'YYYY-MM-DD') not in ('2027-03-25', '2027-07-20')
  and not exists (
    select 1 from public.agenda_events e
    where e.room_id = 'general'
      and e.date = to_char(d, 'YYYY-MM-DD')
      and e.category = 'sala_plena'
  );
