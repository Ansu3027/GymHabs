# GymHabs

Aplicación móvil multiplataforma (Android / iOS / Web) de productividad personal, seguimiento de hábitos y entrenamiento de gimnasio, desarrollada con **React Native**, **Expo Router**, **TypeScript** y **Supabase (PostgreSQL + Auth + Row Level Security)**.

## Características principales

- **Seguimiento de hábitos:** hábitos diarios y semanales (booleanos o numéricos), metas progresivas automáticas por racha, calendario diario y archivado.
- **Entrenamiento y gimnasio:** catálogo bilingüe de ejercicios con multimedia, plantillas semanales de rutinas personalizables, sesiones de entrenamiento en vivo con cronómetro persistente y edición de series en curso.
- **Gestión de tareas y actividades:** creación y seguimiento de tareas por prioridad con recordatorios configurables.
- **Notificaciones locales inteligentes:** programación de recordatorios con canales y sonidos personalizados (`expo-notifications`).
- **Estadísticas y métricas:** panel visual de progreso de hábitos, sesiones completadas y consistencia.
- **Autenticación, seguridad y respaldos:** registro/inicio de sesión con Supabase Auth, políticas estrictas de Row Level Security (RLS) en PostgreSQL y copias de respaldo locales/en la nube.
- **Tema personalizable:** soporte para modo claro/oscuro y colores de acento.

## Stack tecnológico

- **Frontend móvil:** React Native, Expo (SDK 58), Expo Router, TypeScript, React Native Reanimated, Lucide Icons
- **Backend & Base de datos:** Supabase (PostgreSQL, Auth, Storage, RLS, triggers y migraciones SQL)
- **Almacenamiento local y utilidades:** AsyncStorage, Expo Notifications, Expo Haptics, Expo Image/Video
- **Compilación y despliegue:** EAS Build (APK Android)

## Configuración local

1. Clonar el repositorio e instalar dependencias:
   ```bash
   npm install
   ```
2. Copiar `.env.example` a `.env` y configurar las variables de Supabase (`EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY`).
3. Ejecutar la aplicación:
   ```bash
   npm start
   ```

## Autor

**Angelo Plazola** — Ingeniero en Informática | QA Analyst | Software Developer  
[LinkedIn](https://www.linkedin.com/in/angelo-plazola)
