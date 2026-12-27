-- GymHabs Initial Schema (Phase 1)
-- Includes: Profiles, Habits, Habit Logs, Bilingual Exercises + Media,
-- Custom Weekly Routine Templates, Workout Sessions & Sets (with mid-workout edits),
-- Row Level Security (RLS), Indexes, Storage bucket policies, and starter exercises.

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  weight_unit text not null default 'kg' check (weight_unit in ('kg', 'lb')),
  default_rest_sec integer not null default 90 check (default_rest_sec between 10 and 600),
  gender text not null default 'male' check (gender in ('male', 'female')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Trigger to auto-create profile on signup (locked down from public RPC calls)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 2. HABITS & HABIT LOGS
-- ============================================================================
create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  description text,
  frequency_type text not null default 'daily' check (frequency_type in ('daily', 'weekly')),
  target_days_per_week smallint not null default 7 check (target_days_per_week between 1 and 7),
  scheduled_days smallint[] not null default '{1,2,3,4,5,6,7}'::smallint[],
  tracking_type text not null default 'boolean' check (tracking_type in ('boolean', 'numeric')),
  current_target numeric(10,2) not null default 1 check (current_target > 0),
  step_increment numeric(10,2) not null default 0 check (step_increment >= 0),
  progression_streak_days smallint not null default 7 check (progression_streak_days between 3 and 60),
  unit_label text,
  color_hex text not null default '#22C55E',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_habits_user_active on public.habits (user_id, is_archived);

alter table public.habits enable row level security;

create policy "habits_select_own" on public.habits
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "habits_insert_own" on public.habits
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "habits_update_own" on public.habits
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "habits_delete_own" on public.habits
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  log_date date not null default current_date,
  value_completed numeric(10,2) not null default 0 check (value_completed >= 0),
  completed boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (habit_id, log_date)
);

create index idx_habit_logs_user_date on public.habit_logs (user_id, log_date desc);
create index idx_habit_logs_habit_date on public.habit_logs (habit_id, log_date desc);

alter table public.habit_logs enable row level security;

create policy "habit_logs_select_own" on public.habit_logs
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "habit_logs_insert_own" on public.habit_logs
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "habit_logs_update_own" on public.habit_logs
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "habit_logs_delete_own" on public.habit_logs
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 3. EXERCISES (Bilingual ES/EN + Image/GIF/Video reference)
-- ============================================================================
create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  name_es text not null check (char_length(trim(name_es)) between 1 and 120),
  name_en text not null check (char_length(trim(name_en)) between 1 and 120),
  muscle_group text not null check (
    muscle_group in (
      'chest', 'back', 'legs', 'shoulders', 'biceps', 'triceps', 'core', 'glutes', 'calves', 'full_body', 'cardio'
    )
  ),
  instructions_es text,
  media_url text,
  media_type text check (media_type in ('image', 'gif', 'video')),
  media_storage_path text,
  is_custom boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exercises_custom_owner_chk check (
    (is_custom = false and user_id is null) or (is_custom = true and user_id is not null)
  )
);

create index idx_exercises_user on public.exercises (user_id);
create index idx_exercises_muscle_group on public.exercises (muscle_group);

alter table public.exercises enable row level security;

-- Users can view global catalog exercises + their own custom exercises
create policy "exercises_select_catalog_and_own" on public.exercises
  for select to authenticated
  using (user_id is null or (select auth.uid()) = user_id);

create policy "exercises_insert_own" on public.exercises
  for insert to authenticated
  with check (is_custom = true and (select auth.uid()) = user_id);

create policy "exercises_update_own" on public.exercises
  for update to authenticated
  using (is_custom = true and (select auth.uid()) = user_id)
  with check (is_custom = true and (select auth.uid()) = user_id);

create policy "exercises_delete_own" on public.exercises
  for delete to authenticated
  using (is_custom = true and (select auth.uid()) = user_id);

-- ============================================================================
-- 4. ROUTINE TEMPLATES (Unlimited + Assigned to Days of Week 1=Mon .. 7=Sun)
-- ============================================================================
create table public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  description text,
  -- ISO weekday numbers: 1 = Lunes, 2 = Martes, ..., 7 = Domingo
  scheduled_days smallint[] not null default '{}'::smallint[],
  color_hex text not null default '#3B82F6',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint routines_valid_days_chk check (
    scheduled_days <@ array[1,2,3,4,5,6,7]::smallint[]
  )
);

create index idx_routines_user_active on public.routines (user_id, is_archived);

alter table public.routines enable row level security;

create policy "routines_select_own" on public.routines
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "routines_insert_own" on public.routines
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "routines_update_own" on public.routines
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "routines_delete_own" on public.routines
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create table public.routine_exercises (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references public.routines (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete restrict,
  sort_order integer not null default 0,
  target_sets smallint not null default 3 check (target_sets between 1 and 20),
  rep_min smallint not null default 8 check (rep_min between 1 and 100),
  rep_max smallint not null default 12 check (rep_max between 1 and 100 and rep_max >= rep_min),
  rest_seconds integer not null default 90 check (rest_seconds between 10 and 600),
  notes text,
  created_at timestamptz not null default now()
);

create index idx_routine_exercises_routine_order on public.routine_exercises (routine_id, sort_order);
create index idx_routine_exercises_user on public.routine_exercises (user_id);

alter table public.routine_exercises enable row level security;

create policy "routine_exercises_select_own" on public.routine_exercises
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "routine_exercises_insert_own" on public.routine_exercises
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "routine_exercises_update_own" on public.routine_exercises
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "routine_exercises_delete_own" on public.routine_exercises
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 5. WORKOUT SESSIONS & SETS (Supports adding/modifying exercises mid-workout)
-- ============================================================================
create table public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  routine_id uuid references public.routines (id) on delete set null,
  title text not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create index idx_workout_sessions_user_started on public.workout_sessions (user_id, started_at desc);

alter table public.workout_sessions enable row level security;

create policy "workout_sessions_select_own" on public.workout_sessions
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "workout_sessions_insert_own" on public.workout_sessions
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "workout_sessions_update_own" on public.workout_sessions
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "workout_sessions_delete_own" on public.workout_sessions
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create table public.workout_sets (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.workout_sessions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete restrict,
  exercise_order integer not null default 0,
  set_number smallint not null check (set_number between 1 and 30),
  weight numeric(7,2) not null default 0 check (weight >= 0),
  reps smallint not null default 0 check (reps >= 0),
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_workout_sets_session on public.workout_sets (session_id, exercise_order, set_number);
create index idx_workout_sets_user_exercise on public.workout_sets (user_id, exercise_id, created_at desc);

alter table public.workout_sets enable row level security;

create policy "workout_sets_select_own" on public.workout_sets
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "workout_sets_insert_own" on public.workout_sets
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "workout_sets_update_own" on public.workout_sets
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "workout_sets_delete_own" on public.workout_sets
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 6. STORAGE BUCKET FOR USER EXERCISE MEDIA (Images, GIFs, Videos)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'exercise-media',
  'exercise-media',
  false,
  52428800, -- 50 MB max per file (supports short workout reference videos)
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/quicktime']
)
on conflict (id) do nothing;

-- Users can read catalog/* files and their own <user_id>/* files
create policy "exercise_media_select" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'exercise-media'
    and (
      (storage.foldername(name))[1] = 'catalog'
      or (storage.foldername(name))[1] = (select auth.uid())::text
    )
  );

-- Users can upload, overwrite (upsert), and delete only inside their own <user_id>/* folder
create policy "exercise_media_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'exercise-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "exercise_media_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'exercise-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'exercise-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "exercise_media_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'exercise-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- ============================================================================
-- 7. STARTER BILINGUAL EXERCISE CATALOG (ES / EN)
-- ============================================================================
insert into public.exercises (name_es, name_en, muscle_group, instructions_es, is_custom)
values
  ('Press de banca con barra', 'Barbell Bench Press', 'chest', 'Retrae escápulas, baja la barra de forma controlada al pecho medio y empuja manteniendo los pies firmes.', false),
  ('Press inclinado con mancuernas', 'Incline Dumbbell Press', 'chest', 'Banco a 30°, baja las mancuernas con codos a 45° y empuja arriba sin chocarlas.', false),
  ('Aperturas en polea', 'Cable Chest Fly', 'chest', 'Inclina ligeramente el torso, abraza hacia el frente manteniendo leve flexión en codos.', false),
  ('Dominadas', 'Pull-Ups', 'back', 'Agarre prono algo más ancho que los hombros, sube el pecho hacia la barra y baja controlado.', false),
  ('Jalón al pecho', 'Lat Pulldown', 'back', 'Lleva la barra hacia la parte superior del pecho tirando con los codos hacia abajo y atrás.', false),
  ('Remo con barra', 'Barbell Row', 'back', 'Espalda neutra inclinada a 45°, tira la barra hacia el ombligo apretando escápulas.', false),
  ('Remo en polea baja', 'Seated Cable Row', 'back', 'Mantén el torso estable, lleva el agarre al abdomen y controla el retorno.', false),
  ('Sentadilla con barra', 'Barbell Back Squat', 'legs', 'Pies al ancho de hombros, baja rompiendo el paralelo con rodillas alineadas y sube empujando el suelo.', false),
  ('Prensa de piernas', 'Leg Press', 'legs', 'Baja la plataforma controladamente sin despegar la zona lumbar del respaldo.', false),
  ('Peso muerto rumano', 'Romanian Deadlift', 'legs', 'Bisagra de cadera llevando glúteos atrás, barra pegada a las piernas, espalda recta.', false),
  ('Extensión de cuádriceps', 'Leg Extension', 'legs', 'Extiende por completo haciendo una breve pausa arriba y baja controlado.', false),
  ('Curl femoral tumbado', 'Lying Leg Curl', 'legs', 'Mantén la cadera pegada al banco y flexiona llevando los talones hacia los glúteos.', false),
  ('Hip Thrust con barra', 'Barbell Hip Thrust', 'glutes', 'Apoya escápulas en el banco, empuja la cadera arriba apretando glúteos en la cima.', false),
  ('Elevación de talones de pie', 'Standing Calf Raise', 'calves', 'Baja por completo para estirar el gemelo y sube al máximo haciendo pausa arriba.', false),
  ('Press militar con mancuernas', 'Dumbbell Shoulder Press', 'shoulders', 'Core firme, empuja las mancuernas sobre la cabeza sin arquear la espalda baja.', false),
  ('Elevaciones laterales', 'Lateral Raises', 'shoulders', 'Sube las mancuernas hasta la altura de los hombros liderando con los codos.', false),
  ('Curl de bíceps con barra', 'Barbell Bicep Curl', 'biceps', 'Codos pegados al torso, sube sin balancear la espalda y controla la bajada.', false),
  ('Curl martillo con mancuernas', 'Hammer Curl', 'biceps', 'Agarre neutro (pulgares arriba), flexiona de forma controlada sin mover los hombros.', false),
  ('Extensión de tríceps en polea', 'Tricep Cable Pushdown', 'triceps', 'Codos fijos a los costados, extiende por completo abajo y sube controlado.', false),
  ('Plancha abdominal', 'Plank', 'core', 'Cuerpo en línea recta de cabeza a talones, abdomen y glúteos contraídos.', false);

