# Privacy Policy / Política de Privacidad — GymHabs

**Effective Date / Fecha de vigencia:** December 26, 2026  
**Controller / Responsable:** Angelo Plazola  
**Contact / Contacto:** `angeloplazolaase@gmail.com`

---

## Español — Política de Privacidad

### 1. Datos que recopilamos
GymHabs recopila únicamente los datos necesarios para ofrecer el servicio:
- **Cuenta**: correo electrónico y nombre visible (`display_name`).
- **Hábitos y tareas**: nombres, frecuencias, metas, rachas, recordatorios y registros diarios.
- **Entrenamiento**: rutinas, ejercicios personalizados, series, repeticiones, pesos, descansos y métricas corporales opcionales (estatura y peso).
- **Multimedia opcional**: imágenes, GIFs o videos cortos subidos por el usuario para ejercicios personalizados.
- **Contenido comunitario**: recetas y puntuaciones publicadas voluntariamente en Cocina Saludable.

### 2. Finalidad del tratamiento
Usamos estos datos únicamente para sincronizar tu progreso en la nube, calcular estadísticas y sugerencias de sobrecarga progresiva, programar recordatorios locales y permitir respaldos exportables en JSON. **No vendemos tus datos, no mostramos publicidad personalizada ni integramos rastreadores publicitarios de terceros.**

### 3. Seguridad y almacenamiento
- **Infraestructura**: Supabase (PostgreSQL + Auth + Storage) con cifrado en tránsito (HTTPS/TLS) y en reposo.
- **Aislamiento por usuario**: todas las tablas y el bucket privado `exercise-media` están protegidos mediante **Row-Level Security (RLS)** para garantizar que solo cada usuario acceda a sus datos privados.
- **Protección contra contraseñas filtradas**: al registrarte verificamos contraseñas mediante **k-Anonymity** (solo se envían los primeros 5 caracteres del hash SHA-1 a Have I Been Pwned; tu contraseña nunca sale del dispositivo).

### 4. Derechos del usuario (GDPR / CCPA / Protección de Datos)
Puedes ejercer en cualquier momento tus derechos de acceso, rectificación, portabilidad y eliminación:
- **Exportar datos**: disponible directamente en la app en *Configuración → Respaldo local (JSON)*.
- **Eliminar cuenta y datos**: escribe a `angeloplazolaase@gmail.com` desde tu correo registrado. Eliminaremos permanentemente tu cuenta y registros asociados en un plazo máximo de 15 días hábiles.

### 5. Privacidad de menores
GymHabs no está dirigida a menores de 13 años (ni menores de 16 años en el Espacio Económico Europeo sin consentimiento parental).

---

## English — Privacy Policy

### 1. Data We Collect
GymHabs collects only the data required to provide its core functionality:
- **Account**: email address and display name.
- **Habits & Tasks**: titles, schedules, targets, streaks, reminders, and completion logs.
- **Workouts**: routines, custom exercises, sets, reps, weights, rest timers, and optional body metrics (height/weight).
- **Optional Media**: images, GIFs, or short videos voluntarily uploaded for custom exercises.
- **Community Content**: recipes and ratings voluntarily submitted by the user.

### 2. How We Use Data
Your data is used solely for cloud synchronization, progress analytics, local reminders, and user-initiated JSON backups. **We do not sell personal data, display targeted ads, or embed third-party ad trackers.**

### 3. Security & Storage
Data is stored on Supabase (PostgreSQL & private Storage) with TLS encryption in transit, encryption at rest, strict per-user **Row-Level Security (RLS)**, and client-side **k-Anonymity** breached-password checks during signup.

### 4. Your Rights & Account Deletion
You can export your full dataset in JSON format at any time from *Settings → Local Backup*. To request permanent deletion of your account and all associated data, email `angeloplazolaase@gmail.com` from your registered address (processed within 15 business days).

