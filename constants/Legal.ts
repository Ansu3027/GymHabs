export type LegalTabId = 'privacy' | 'terms' | 'health' | 'licenses';

export interface LegalSection {
  heading: string;
  body: string;
}

export interface LegalDocument {
  id: LegalTabId;
  shortLabel: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  sections: LegalSection[];
}

export const LEGAL_EFFECTIVE_DATE = '26 de diciembre de 2026';
export const LEGAL_CONTACT_EMAIL = 'angeloplazolaase@gmail.com';
export const LEGAL_APP_NAME = 'GymHabs';
export const LEGAL_OWNER_NAME = 'Angelo Plazola';

export const LEGAL_DOCUMENTS: Record<LegalTabId, LegalDocument> = {
  privacy: {
    id: 'privacy',
    shortLabel: 'Privacidad',
    title: 'Política de Privacidad',
    subtitle: 'Cómo recopilamos, protegemos y gestionamos tus datos personales en GymHabs.',
    lastUpdated: LEGAL_EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Responsable del tratamiento',
        body: `${LEGAL_APP_NAME} es una aplicación desarrollada y operada por ${LEGAL_OWNER_NAME}. Para cualquier consulta, solicitud de acceso, rectificación o eliminación de datos puedes escribir a ${LEGAL_CONTACT_EMAIL}.`,
      },
      {
        heading: '2. Datos que recopilamos',
        body: 'Recopilamos únicamente la información necesaria para brindarte el servicio:\n• Datos de cuenta: correo electrónico y nombre de usuario (display name).\n• Datos de hábitos y tareas: nombres, frecuencias, metas, rachas, recordatorios y registros diarios.\n• Datos de entrenamiento: rutinas, ejercicios personalizados, series, repeticiones, pesos, tiempos de descanso y métricas corporales opcionales (estatura y peso).\n• Multimedia opcional: imágenes, GIFs o videos cortos que subas voluntariamente para tus ejercicios personalizados.\n• Contenido comunitario: recetas y valoraciones que decidas publicar en Cocina Saludable.',
      },
      {
        heading: '3. Uso y finalidad de los datos',
        body: 'Usamos tus datos exclusivamente para sincronizar tu cuenta en la nube, calcular tus rachas, estadísticas y sugerencias de sobrecarga progresiva, programar recordatorios locales en tu dispositivo y permitir respaldos exportables en formato JSON. NO vendemos tus datos, NO mostramos publicidad personalizada y NO usamos rastreadores publicitarios de terceros.',
      },
      {
        heading: '4. Seguridad y almacenamiento',
        body: '• Base de datos y autenticación: los datos se almacenan en Supabase (PostgreSQL) con cifrado en tránsito (HTTPS/TLS) y en reposo.\n• Aislamiento por usuario: todas las tablas y el bucket privado de multimedia (exercise-media) están protegidos mediante políticas estrictas de Row-Level Security (RLS) para que solo tú puedas acceder a tus registros privados.\n• Protección de contraseñas: al registrarte verificamos si tu contraseña aparece en filtraciones públicas mediante el protocolo k-Anonymity (solo se envían los primeros 5 caracteres del hash SHA-1; tu contraseña nunca sale del dispositivo).\n• Notificaciones y copias locales: los recordatorios y respaldos locales se gestionan en el almacenamiento de tu dispositivo.',
      },
      {
        heading: '5. Derechos del usuario (GDPR / CCPA / Protección de Datos)',
        body: 'En cualquier momento tienes derecho a:\n• Acceder y exportar todos tus datos en formato JSON desde Configuración → Respaldo local.\n• Rectificar o actualizar tu perfil, hábitos, rutinas y registros directamente en la app.\n• Solicitar la eliminación permanente de tu cuenta y todos los datos asociados escribiendo a ' +
          LEGAL_CONTACT_EMAIL +
          ' desde el correo registrado (procesamos la solicitud en un plazo máximo de 15 días hábiles).',
      },
      {
        heading: '6. Privacidad de menores',
        body: `${LEGAL_APP_NAME} no está dirigida a menores de 13 años (o 16 años en jurisdicciones de la Unión Europea donde aplique el RGPD sin consentimiento parental). Si detectamos datos de un menor sin autorización, procederemos a eliminarlos de inmediato.`,
      },
      {
        heading: '7. Cambios en esta política',
        body: 'Podemos actualizar esta Política de Privacidad para reflejar mejoras técnicas o requisitos legales. La fecha de la última revisión siempre aparecerá en la parte superior de este documento.',
      },
    ],
  },
  terms: {
    id: 'terms',
    shortLabel: 'Términos',
    title: 'Términos y Condiciones de Uso',
    subtitle: 'Reglas de uso, responsabilidades y condiciones del servicio de GymHabs.',
    lastUpdated: LEGAL_EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Aceptación de los términos',
        body: `Al crear una cuenta o utilizar ${LEGAL_APP_NAME}, confirmas que has leído y aceptado estos Términos y Condiciones, la Política de Privacidad y el Aviso de Salud. Si no estás de acuerdo con alguna condición, debes abstenerte de usar la aplicación.`,
      },
      {
        heading: '2. Registro y seguridad de la cuenta',
        body: 'Debes proporcionar una dirección de correo electrónico válida y mantener la confidencialidad de tu contraseña. Eres responsable de toda actividad realizada desde tu cuenta. Notifícanos a ' +
          LEGAL_CONTACT_EMAIL +
          ' si sospechas de un acceso no autorizado.',
      },
      {
        heading: '3. Uso aceptable y contenido del usuario',
        body: 'Al subir ejercicios personalizados, multimedia o recetas comunitarias, declaras contar con los derechos necesarios sobre dicho contenido y te comprometes a no publicar material ilegal, ofensivo, engañoso, con derechos de autor de terceros sin permiso ni enlaces maliciosos. Nos reservamos el derecho de retirar contenido que incumpla estas normas.',
      },
      {
        heading: '4. Propiedad intelectual',
        body: `El código fuente de ${LEGAL_APP_NAME} se distribuye bajo licencia MIT, salvo los logotipos, marcas o contenidos de terceros que conservan sus respectivas licencias. Tú conservas la titularidad total de tus registros personales, rutinas y notas.`,
      },
      {
        heading: '5. Disponibilidad y limitación de responsabilidad',
        body: `${LEGAL_APP_NAME} se proporciona "tal cual" ("as is") y "según disponibilidad", sin garantías explícitas o implícitas de disponibilidad ininterrumpida. Aunque aplicamos buenas prácticas de seguridad y respaldos, recomendamos exportar periódicamente tu copia JSON desde Configuración. En la máxima medida permitida por la ley, el desarrollador no será responsable por daños indirectos, pérdida de datos o lesiones derivadas del uso de la app.`,
      },
      {
        heading: '6. Modificaciones y terminación',
        body: 'Podemos actualizar funcionalidades o estos términos en cualquier momento. Puedes dejar de usar la aplicación y solicitar la eliminación de tu cuenta cuando desees.',
      },
    ],
  },
  health: {
    id: 'health',
    shortLabel: 'Salud',
    title: 'Aviso de Salud y Fitness',
    subtitle: 'Información importante antes de entrenar o seguir recetas en GymHabs.',
    lastUpdated: LEGAL_EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Carácter estrictamente informativo',
        body: `${LEGAL_APP_NAME} es una herramienta personal de seguimiento de hábitos, rutinas de entrenamiento y recetas. Ningún contenido de la app (incluyendo sugerencias automáticas de sobrecarga progresiva, cálculo de 1RM estimado, descripciones de ejercicios o valores nutricionales aproximados) constituye consejo médico, diagnóstico, tratamiento ni prescripción profesional.`,
      },
      {
        heading: '2. Consulta profesional',
        body: 'Antes de iniciar cualquier programa de ejercicio físico intenso o cambio en tu alimentación, consulta con un médico, fisioterapeuta, entrenador certificado o nutricionista, especialmente si tienes lesiones previas, condiciones cardiovasculares, metabólicas o estás embarazada.',
      },
      {
        heading: '3. Asunción de responsabilidad',
        body: 'El usuario asume plena responsabilidad por la correcta ejecución técnica de los ejercicios, la selección de cargas seguras y la verificación de ingredientes o alérgenos en las recetas. Detén inmediatamente cualquier ejercicio si experimentas dolor agudo, mareos o falta de aire.',
      },
    ],
  },
  licenses: {
    id: 'licenses',
    shortLabel: 'Licencias',
    title: 'Licencias y Software Libre',
    subtitle: 'Licencia del proyecto y atribución a librerías de código abierto.',
    lastUpdated: LEGAL_EFFECTIVE_DATE,
    sections: [
      {
        heading: '1. Licencia de GymHabs',
        body: `${LEGAL_APP_NAME} © 2026 ${LEGAL_OWNER_NAME}. Distribuido bajo la Licencia MIT. Puedes consultar el repositorio oficial en https://github.com/Ansu3027/GymHabs.`,
      },
      {
        heading: '2. Componentes de código abierto utilizados',
        body: 'Esta aplicación integra proyectos de código abierto bajo licencias MIT / Apache 2.0:\n• React & React Native (Meta Platforms, Inc. — MIT)\n• Expo & Expo Router (650 Industries, Inc. — MIT)\n• Supabase JS Client (Supabase, Inc. — MIT)\n• Lucide React Native (Lucide Contributors — ISC)\n• React Native Reanimated & SVG (Software Mansion — MIT)',
      },
      {
        heading: '3. Contacto legal y reporte de vulnerabilidades',
        body: `Para reportes de seguridad, derechos de autor o privacidad, contáctanos en ${LEGAL_CONTACT_EMAIL}.`,
      },
    ],
  },
};

