export type WeightUnit = 'kg' | 'lb';
export type UserGender = 'male' | 'female';
export type FrequencyType = 'daily' | 'weekly';
export type TrackingType = 'boolean' | 'numeric';
export type MediaType = 'image' | 'gif' | 'video';
export type EquipmentType =
  | 'barbell'
  | 'dumbbell'
  | 'machine'
  | 'cable'
  | 'calisthenics'
  | 'kettlebell'
  | 'bands'
  | 'cardio'
  | 'free_weight';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'legs'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'core'
  | 'glutes'
  | 'calves'
  | 'full_body'
  | 'cardio';

export interface Profile {
  id: string;
  display_name: string | null;
  weight_unit: WeightUnit;
  default_rest_sec: number;
  height_cm: number | null;
  body_weight_kg: number | null;
  gender?: UserGender;
  created_at: string;
  updated_at: string;
}

export interface Habit {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  frequency_type: FrequencyType;
  target_days_per_week: number;
  scheduled_days: number[]; // 1 = Lunes .. 7 = Domingo
  tracking_type: TrackingType;
  current_target: number;
  step_increment: number;
  progression_streak_days: number;
  unit_label: string | null;
  color_hex: string;
  category: ActivityCategory;
  priority: PriorityLevel;
  reminder_enabled: boolean;
  reminder_time: string | null;
  notification_ids: string[];
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface HabitLog {
  id: string;
  habit_id: string;
  user_id: string;
  log_date: string; // YYYY-MM-DD
  value_completed: number;
  completed: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Exercise {
  id: string;
  user_id: string | null;
  name_es: string;
  name_en: string;
  muscle_group: MuscleGroup;
  equipment_type: EquipmentType;
  difficulty: DifficultyLevel;
  secondary_muscles: string[];
  instructions_es: string | null;
  media_url: string | null;
  media_type: MediaType | null;
  media_storage_path: string | null;
  is_custom: boolean;
  created_at: string;
  updated_at: string;
}

export interface Routine {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  scheduled_days: number[]; // 1 = Lunes .. 7 = Domingo
  color_hex: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface RoutineExercise {
  id: string;
  routine_id: string;
  user_id: string;
  exercise_id: string;
  sort_order: number;
  target_sets: number;
  rep_min: number;
  rep_max: number;
  rest_seconds: number;
  notes: string | null;
  created_at: string;
  exercise?: Exercise;
}

export interface WorkoutSession {
  id: string;
  user_id: string;
  routine_id: string | null;
  title: string;
  started_at: string;
  finished_at: string | null;
  notes: string | null;
  created_at: string;
}

export interface WorkoutSet {
  id: string;
  session_id: string;
  user_id: string;
  exercise_id: string;
  exercise_order: number;
  set_number: number;
  weight: number;
  reps: number;
  duration_seconds: number | null;
  completed: boolean;
  created_at: string;
}

export type ActivityCategory = 'personal' | 'gym' | 'health' | 'work' | 'study';
export type HabitCategory = ActivityCategory;
export type PriorityLevel = 'urgent' | 'important' | 'low';
export type ActivityPriority = PriorityLevel;

export interface Activity {
  id: string;
  user_id: string;
  title: string;
  notes: string | null;
  category: ActivityCategory;
  priority: PriorityLevel;
  due_date: string; // YYYY-MM-DD
  reminder_time: string | null; // HH:MM
  reminder_enabled: boolean;
  notification_id: string | null;
  is_completed: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export const ACTIVITY_CATEGORY_LABELS: Record<
  ActivityCategory,
  { label: string; color: string }
> = {
  personal: { label: 'Personal', color: '#8B5CF6' },
  gym: { label: 'Gym', color: '#3B82F6' },
  health: { label: 'Salud', color: '#22C55E' },
  work: { label: 'Trabajo', color: '#F59E0B' },
  study: { label: 'Estudio', color: '#06B6D4' },
};

export const PRIORITY_LABELS: Record<
  PriorityLevel,
  { label: string; color: string; emoji: string }
> = {
  urgent: { label: 'Urgente', color: '#EF4444', emoji: '🔴' },
  important: { label: 'Importante', color: '#F59E0B', emoji: '🟠' },
  low: { label: 'Baja', color: '#64748B', emoji: '⚪' },
};

export const ACTIVITY_PRIORITY_LABELS = PRIORITY_LABELS;

export const WEEKDAYS_ES = [
  { id: 1, short: 'Lun', full: 'Lunes' },
  { id: 2, short: 'Mar', full: 'Martes' },
  { id: 3, short: 'Mié', full: 'Miércoles' },
  { id: 4, short: 'Jue', full: 'Jueves' },
  { id: 5, short: 'Vie', full: 'Viernes' },
  { id: 6, short: 'Sáb', full: 'Sábado' },
  { id: 7, short: 'Dom', full: 'Domingo' },
] as const;

export const EQUIPMENT_LABELS: Record<EquipmentType, string> = {
  barbell: 'Barra',
  dumbbell: 'Mancuernas',
  machine: 'Máquina',
  cable: 'Polea',
  calisthenics: 'Calistenia',
  kettlebell: 'Pesa rusa',
  bands: 'Bandas',
  cardio: 'Cardio',
  free_weight: 'Peso libre',
};

export const DIFFICULTY_LABELS: Record<DifficultyLevel, { label: string; color: string }> = {
  beginner: { label: 'Principiante', color: '#22C55E' },
  intermediate: { label: 'Intermedio', color: '#F59E0B' },
  advanced: { label: 'Avanzado', color: '#EF4444' },
};

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, { es: string; en: string }> = {
  chest: { es: 'Pecho', en: 'Chest' },
  back: { es: 'Espalda', en: 'Back' },
  legs: { es: 'Piernas', en: 'Legs' },
  shoulders: { es: 'Hombros', en: 'Shoulders' },
  biceps: { es: 'Bíceps', en: 'Biceps' },
  triceps: { es: 'Tríceps', en: 'Triceps' },
  core: { es: 'Core / Abdomen', en: 'Core' },
  glutes: { es: 'Glúteos', en: 'Glutes' },
  calves: { es: 'Gemelos', en: 'Calves' },
  full_body: { es: 'Cuerpo completo', en: 'Full Body' },
  cardio: { es: 'Cardio', en: 'Cardio' },
};

export type RecipeGoal = 'gain' | 'lose' | 'maintain';
export type RecipeMealType = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'shake';

export interface Recipe {
  id: string;
  user_id: string | null;
  author_name: string;
  title: string;
  goal: RecipeGoal;
  meal_type: RecipeMealType;
  image_url: string | null;
  prep_minutes: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  ingredients: string[];
  steps: string[];
  avg_rating: number;
  rating_count: number;
  is_community: boolean;
  created_at: string;
}

export const RECIPE_GOAL_LABELS: Record<
  RecipeGoal,
  { label: string; short: string; color: string }
> = {
  gain: { label: 'Subir peso / Volumen', short: 'Subir peso', color: '#3B82F6' },
  lose: { label: 'Bajar peso / Definición', short: 'Bajar peso', color: '#22C55E' },
  maintain: { label: 'Mantenimiento / Proteína', short: 'Mantener', color: '#F59E0B' },
};

export const RECIPE_MEAL_LABELS: Record<RecipeMealType, string> = {
  breakfast: 'Desayuno',
  lunch: 'Almuerzo',
  dinner: 'Cena',
  snack: 'Snack',
  shake: 'Batido',
};

export function getIsoWeekday(date: Date = new Date()): number {
  const day = date.getDay(); // 0 = Sun .. 6 = Sat
  return day === 0 ? 7 : day;
}

