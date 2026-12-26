# GymHabs

![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?style=flat-square&logo=react&logoColor=black)
![Expo](https://img.shields.io/badge/Expo-SDK_58-000020?style=flat-square&logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%2B_RLS-3FCF8E?style=flat-square&logo=supabase&logoColor=white)
![Platform](https://img.shields.io/badge/Platform-Android_%7C_iOS_%7C_Web-0B1120?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

**Cross-platform mobile application (Android / iOS / Web)** for personal habit tracking, task management, and gym workout logging — built with **React Native**, **Expo Router**, **TypeScript**, and **Supabase (PostgreSQL + Auth + Row Level Security)**.

> **Aplicación móvil multiplataforma** de productividad personal, seguimiento de hábitos con metas progresivas, gestión de tareas y registro de entrenamientos de gimnasio.

---

## Key Features / Características principales

- **Progressive Habit Tracking (`Hábitos`):** Daily and weekly habits (boolean or numeric targets), automatic progressive goal increments based on streaks, custom colors, scheduling by weekday, and archiving.
- **Gym & Live Workout Sessions (`Gym`):** Bilingual exercise catalog with media preview, interactive muscle body map, customizable weekly routine templates, live workout timer persisted across app restarts (`AsyncStorage`), and mid-workout set editing.
- **Task & Activity Management (`Tareas`):** Priority-based daily activities with completion tracking and smart reminders.
- **Custom Local Notifications:** Configurable reminder channels and custom alert sounds (`bell`, `gym_chime`, `pulse`, or vibration-only) via `expo-notifications`.
- **Progress Analytics (`Estadísticas`):** Visual charts for habit consistency, completed sessions, and workout history.
- **Security, Auth & Backups:** Supabase Auth, strict PostgreSQL **Row Level Security (RLS)** policies per user, locked-down `SECURITY DEFINER` signup triggers, and JSON snapshot backup support.
- **Personalization:** Light/dark theme switcher and custom accent colors.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Mobile & Web UI** | React Native, Expo SDK 58, Expo Router (typed routes), TypeScript, React Native Reanimated, Lucide Icons, React Native SVG |
| **Backend & Database** | Supabase (PostgreSQL, Auth, Storage, Row Level Security, SQL Migrations & Triggers) |
| **Device & Storage** | AsyncStorage, Expo Notifications, Expo Haptics, Expo Image, Expo Video, Expo Image Picker |
| **Build & Distribution** | EAS Build (Android APK / App Bundle) |

---

## Project Structure

```text
GymHabs/
├── app/
│   ├── (auth)/          # Authentication screens (login / signup)
│   ├── (tabs)/          # Main tabs: Hoy, Hábitos, Tareas, Gym, Estadísticas
│   ├── workout.tsx      # Live workout tracker with persistent timer
│   └── recipes.tsx      # Fitness recipes catalog
├── components/          # Modals, HabitCard, MuscleBodyMap, StatsCharts, Settings
├── constants/           # Theme palettes, colors, motivational quotes
├── lib/                 # Supabase client, domain modules, notifications, backups
├── providers/           # AuthProvider & ThemeProvider contexts
├── supabase/migrations/ # PostgreSQL schema, indexes, RLS policies & triggers
├── __tests__/           # Vitest unit tests (habits, gym, notifications, security)
└── types/               # Strict TypeScript database models
```

---

## Getting Started

1. **Clone & install dependencies:**
   ```bash
   git clone https://github.com/Ansu3027/GymHabs.git
   cd GymHabs
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env` and add your Supabase project URL and publishable key (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_KEY`).
3. **Apply the database schema:**
   Run `supabase/migrations/0001_initial_schema.sql` in your Supabase SQL Editor.
4. **Run tests & typecheck:**
   ```bash
   npm test
   npm run typecheck
   ```
5. **Start the app:**
   ```bash
   npm start
   ```
6. **Build Android APK (EAS):**
   ```bash
   npm run build:apk
   ```

---

## Legal & Security

- [Privacy Policy / Política de Privacidad](./PRIVACY_POLICY.md)
- [Terms of Service & Health Disclaimer](./TERMS_OF_SERVICE.md)
- [Security Policy](./SECURITY.md)
- [MIT License](./LICENSE)

## Releases

Check the [Releases](https://github.com/Ansu3027/GymHabs/releases) tab for versioned snapshots (`v1.0.0`) and Android APK builds.

## Author

**Angelo Plazola** — Computer Engineer | QA Analyst | Software Developer  
[LinkedIn](https://www.linkedin.com/in/angelo-plazola) · [GitHub](https://github.com/Ansu3027)
