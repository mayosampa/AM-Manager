export type LegalDocType = 'terms' | 'privacy' | 'dpa' | 'cookies';

// =============================================================================
// RELLENAR ANTES DE LANZAMIENTO PÚBLICO — Datos identificativos Art. 10 LSSI-CE
// =============================================================================
export const TITULAR_NOMBRE = '[NOMBRE COMPLETO O RAZÓN SOCIAL DEL TITULAR — RELLENAR ANTES DE LANZAMIENTO PÚBLICO]';
export const TITULAR_NIF = '[NIF / CIF DEL TITULAR — RELLENAR ANTES DE LANZAMIENTO PÚBLICO]';
export const TITULAR_DOMICILIO = '[DOMICILIO FISCAL / PROFESIONAL EN ESPAÑA — RELLENAR ANTES DE LANZAMIENTO PÚBLICO]';
export const CONTACTO_EMAIL = 'contacto@ammanager.es'; // RELLENAR / VERIFICAR ANTES DE LANZAMIENTO PÚBLICO

export const LEGAL_VERSION = '1.1';
export const CURRENT_DPA_VERSION = '2026-04-v1';
export const LEGAL_UPDATED_AT = 'Abril 2026';

export interface LegalSection {
  title: string;
  paragraphs: string[];
  highlight?: string;
}

export interface LegalDocumentContent {
  id: LegalDocType;
  tabLabel: string;
  heading: string;
  subtitle: string;
  sections: LegalSection[];
}

export const LEGAL_DOCUMENTS: Record<LegalDocType, LegalDocumentContent> = {
  terms: {
    id: 'terms',
    tabLabel: 'Aviso Legal y Condiciones',
    heading: 'Aviso Legal y Condiciones Generales de Uso',
    subtitle: 'Ley 34/2002 (LSSI-CE) · Plataforma AM Manager (ammanager.es)',
    sections: [
      {
        title: '1. Titular de la Plataforma e Información General (Art. 10 LSSI-CE)',
        paragraphs: [
          `En cumplimiento del artículo 10 de la Ley 34/2002, de 11 de julio, de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE), se informa que la plataforma web AM Manager (https://ammanager.es) es titularidad de: ${TITULAR_NOMBRE}, con NIF/CIF ${TITULAR_NIF} y domicilio a efectos de notificaciones en ${TITULAR_DOMICILIO}.`,
          `Canal oficial de soporte técnico, privacidad y notificaciones legales: ${CONTACTO_EMAIL}.`,
        ],
      },
      {
        title: '2. Objeto y Condiciones de Acceso',
        paragraphs: [
          'El registro y acceso a AM Manager está reservado a entrenadores, analistas, coordinadores, directores deportivos y representantes autorizados de clubes o entidades deportivas mayores de 18 años. Cada cuenta es personal e intransferible y está protegida mediante credenciales autenticadas.',
          'El usuario se compromete a custodiar diligentemente su contraseña (mínimo 8 caracteres), a cerrar sesión cuando utilice dispositivos compartidos del club y a no realizar usos ilícitos, automatizados o contrarios a la buena fe.',
        ],
      },
      {
        title: '3. Propiedad Intelectual e Industrial',
        paragraphs: [
          'El código fuente, arquitectura, interfaz visual, pizarra táctica interactiva, generadores de informes PDF/MP4, denominación AM Manager y logotipos asociados son titularidad exclusiva de sus autores y están protegidos por la normativa española y europea de propiedad intelectual e industrial.',
          'El contenido táctico, ejercicios, actas y datos deportivos introducidos por cada club pertenecen íntegramente al club o entrenador titular de la cuenta.',
        ],
      },
      {
        title: '4. Consulta de Competiciones Públicas, Gestión de Plantillas y Limitación de Responsabilidad',
        paragraphs: [
          'La herramienta opcional de sincronización federativa consulta exclusivamente datos públicos de competiciones, calendarios, horarios y clasificaciones de clubes (personas jurídicas), nunca fichas personales ni sanciones individuales de jugadores.',
          'Los datos de plantilla, dorsales y disponibilidad son introducidos directamente bajo responsabilidad del propio club o entrenador de forma manual o mediante importación de sus propios archivos (CSV/Excel). AM Manager no es una aplicación oficial de ninguna federación ni garantiza la disponibilidad o exactitud de servidores externos de terceros.',
          'Asimismo, AM Manager proporciona la infraestructura técnica bajo estándares de seguridad comercial razonables, sin asumir responsabilidad por decisiones deportivas, médicas o disciplinarias adoptadas por el cuerpo técnico ni por pérdidas derivadas de credenciales comprometidas por el usuario.',
        ],
      },
      {
        title: '5. Legislación Aplicable y Jurisdicción',
        paragraphs: [
          'Las presentes condiciones se rigen íntegramente por la legislación española y de la Unión Europea. Para la resolución de controversias, las partes se someterán a los Juzgados y Tribunales competentes en España conforme a derecho.',
        ],
      },
    ],
  },
  privacy: {
    id: 'privacy',
    tabLabel: 'Política de Privacidad (RGPD)',
    heading: 'Política de Privacidad y Protección de Datos',
    subtitle: 'Reglamento (UE) 2016/679 (RGPD) y Ley Orgánica 3/2018 (LOPDGDD)',
    sections: [
      {
        title: '1. Roles de Tratamiento: Club/Entrenador vs. AM Manager',
        paragraphs: [
          'a) Datos de cuenta del entrenador/usuario (correo electrónico, credenciales cifradas y registro de aceptación de términos/DPA): AM Manager (ammanager.es) actúa como Responsable del Tratamiento para prestar el servicio SaaS, gestionar la autenticación y garantizar la seguridad técnica.',
          'b) Datos deportivos de plantillas y jugadores introducidos manualmente o mediante archivo propio del club (apodo o nombre, dorsal, posición, estadísticas, convocatorias o disponibilidad): el Club Deportivo o Entrenador titular de la cuenta actúa como único RESPONSABLE DEL TRATAMIENTO (art. 4.7 RGPD), actuando AM Manager estrictamente como ENCARGADO DEL TRATAMIENTO (art. 28 RGPD) bajo las estipulaciones del Contrato de Encargo integrado.',
        ],
        highlight:
          'CLÁUSULA OBLIGATORIA SOBRE MENORES DE EDAD Y FÚTBOL BASE (Art. 8 RGPD y Art. 7 LOPDGDD): Si el entrenador o club registra datos de jugadores menores de edad —y especialmente menores de 14 años en España—, el Club/Entrenador declara y garantiza contar previamente con autorización del club y con el consentimiento expreso de los padres o tutores legales del menor. AM Manager incorpora el «Modo Fútbol Base» activo por defecto en Fútbol 7 para minimizar datos de menores y recomienda usar únicamente apodos o iniciales.',
      },
      {
        title: '2. Finalidades, Minimización y Base Jurídica del Tratamiento',
        paragraphs: [
          'Ejecución de la relación contractual y prestación del software de gestión deportiva (art. 6.1.b RGPD). No se tratan categorías especiales de salud (diagnósticos clínicos): el usuario únicamente puede indicar el estado operativo de disponibilidad deportiva.',
          'Seguridad de la plataforma, prevención de accesos no autorizados mediante aislamiento multi-tenant RLS por usuario y club (Row Level Security) y cumplimiento de obligaciones legales (arts. 6.1.c y 6.1.f RGPD).',
        ],
      },
      {
        title: '3. Subencargados de Infraestructura y Garantías Internacionales',
        paragraphs: [
          'AM Manager utiliza proveedores cloud con cifrado en tránsito (TLS/HTTPS) y en reposo, alojados en la Unión Europea o bajo Cláusulas Contractuales Tipo (SCC) aprobadas por la Comisión Europea:',
          '• Supabase (Autenticación y Base de Datos PostgreSQL con aislamiento RLS estricto).',
          '• Vercel (Alojamiento web y funciones serverless ejecutadas en región europea cdg1 — París).',
          'No vendemos, cedemos ni compartimos datos de tu club ni de tus jugadores con terceros ni utilizamos servicios externos para obtener datos personales.',
        ],
      },
      {
        title: '4. Conservación y Supresión Completa de los Datos',
        paragraphs: [
          'Los datos se conservarán mientras la cuenta permanezca activa o hasta que el usuario o club ejerza el borrado completo desde «Configuración → Eliminar todos mis datos y cerrar cuenta», que elimina irreversiblemente los registros de negocio, el perfil y la cuenta de autenticación.',
        ],
      },
      {
        title: '5. Derechos ARSOLP y Autoridad de Control (AEPD)',
        paragraphs: [
          `El usuario y los interesados (a través de su club como responsable) pueden ejercer sus derechos de Acceso, Rectificación, Supresión, Oposición, Limitación del tratamiento y Portabilidad desde el panel de Configuración o escribiendo a ${CONTACTO_EMAIL}.`,
          'Asimismo, asiste el derecho a presentar una reclamación ante la Agencia Española de Protección de Datos (www.aepd.es) si consideran vulnerados sus derechos.',
        ],
      },
    ],
  },
  dpa: {
    id: 'dpa',
    tabLabel: 'Contrato de Encargo (DPA Art. 28)',
    heading: 'Contrato de Encargo de Tratamiento (DPA)',
    subtitle: `Artículo 28.3 del RGPD · Versión ${CURRENT_DPA_VERSION}`,
    sections: [
      {
        title: '1. Objeto, Naturaleza, Finalidad y Duración del Encargo',
        paragraphs: [
          `El presente Acuerdo de Encargo de Tratamiento (DPA) regula el tratamiento de datos personales de plantillas y actividad deportiva efectuado por ${TITULAR_NOMBRE} (en adelante, el «ENCARGADO») por cuenta del Club Deportivo o Entrenador suscriptor (en adelante, el «RESPONSABLE»), conforme al artículo 28.3 del RGPD.`,
          'La finalidad exclusiva es la prestación del servicio SaaS AM Manager (gestión técnica de plantillas, convocatorias, actas de partido, planificación y pizarra táctica). La duración coincide íntegramente con la vigencia de la cuenta activa en la plataforma.',
        ],
      },
      {
        title: '2. Instrucciones Documentadas y Deber de Confidencialidad',
        paragraphs: [
          'El Encargado tratará los datos únicamente siguiendo instrucciones documentadas del Responsable a través de la propia interfaz de la aplicación, no pudiendo utilizarlos para fines propios ni distintos de la prestación del servicio.',
          'Todo el personal o colaborador autorizado para acceder a sistemas de soporte está sujeto a deber legal o contractual estricto de confidencialidad y secreto profesional incluso tras finalizar su relación.',
        ],
      },
      {
        title: '3. Medidas Técnicas y Organizativas de Seguridad (Art. 32 RGPD)',
        paragraphs: [
          'El Encargado implementa medidas apropiadas al riesgo: cifrado TLS en tránsito y en reposo en base de datos, autenticación por tokens JWT firmados, políticas RLS (Row Level Security) de aislamiento por usuario y pertenencia a club, cabeceras HTTP de seguridad (HSTS, X-Frame-Options, nosniff) y limpieza automática de cachés locales (`localStorage`, `sessionStorage` e `IndexedDB`) al cerrar sesión.',
          'El sistema incorpora por diseño controles de minimización para categorías base («Modo Fútbol Base») que ocultan campos innecesarios para menores.',
        ],
      },
      {
        title: '4. Notificación de Brechas de Seguridad (< 72 horas · Art. 33 RGPD)',
        paragraphs: [
          'En caso de producirse una violación de seguridad que afecte a datos personales tratados por cuenta del Responsable, el Encargado la notificará sin dilación indebida y, en todo caso, en un plazo máximo inferior a 72 horas desde que tenga constancia, aportando la información necesaria para su evaluación y eventual notificación ante la AEPD o interesados.',
        ],
      },
      {
        title: '5. Subencargados Autorizados y Transferencias',
        paragraphs: [
          'El Responsable autoriza de forma general el uso de los siguientes subencargados de infraestructura esenciales, sujetos a obligaciones equivalentes de protección de datos y ubicados en la UE/EEE o amparados por Cláusulas Contractuales Tipo:',
          '• Supabase Inc. (PostgreSQL y Supabase Auth).',
          '• Vercel Inc. (Hosting y Serverless Functions en región europea cdg1 — París).',
          'Cualquier sustitución o incorporación de nuevos subencargados será notificada con antelación razonable para permitir la oposición fundada del Responsable.',
        ],
      },
      {
        title: '6. Asistencia en Derechos ARSOLP y Devolución / Supresión al Finalizar',
        paragraphs: [
          'El Encargado pone a disposición del Responsable herramientas automatizadas de exportación íntegra en JSON (Art. 20 RGPD) y supresión definitiva en servidor (Art. 17 RGPD) para atender las solicitudes de los interesados sin dilación.',
          'Al finalizar la relación de servicio o al ejecutar el borrado definitivo de cuenta, el Encargado suprimirá todos los datos personales y copias activas en bases de datos y almacenamiento asociado, salvo obligación legal de bloqueo/conservación que exija lo contrario (conservación máxima operativa tras baja definitiva: 0 días en tablas activas; copias de seguridad cifradas rotadas conforme a política del proveedor).',
        ],
      },
    ],
  },
  cookies: {
    id: 'cookies',
    tabLabel: 'Política de Cookies',
    heading: 'Política de Cookies y Almacenamiento Local Técnico',
    subtitle: 'Transparencia LSSI-CE (art. 22.2) y Guía de Cookies AEPD',
    sections: [
      {
        title: '1. Uso Exclusivo de Almacenamiento Técnico Esencial (Sin Publicidad ni Rastreadores)',
        paragraphs: [
          'AM Manager NO utiliza cookies publicitarias, de perfilado comportamental, analítica invasiva ni rastreadores de terceros (ni realiza peticiones externas a fuentes de Google Fonts).',
          'De conformidad con el artículo 22.2 de la LSSI-CE, el almacenamiento utilizado es exclusivamente técnico y estrictamente necesario para prestar el servicio solicitado por el usuario y permitir el modo offline de la pizarra táctica.',
        ],
      },
      {
        title: '2. Detalle Técnico de Elementos Almacenados en tu Dispositivo',
        paragraphs: [
          '• Sesión autenticada (Supabase Auth · localStorage `sb-*-auth-token`): mantiene tu sesión activa de forma segura mediante tokens JWT firmados.',
          '• Caché de rendimiento SWR (`am_cache_v1_*` en localStorage): acelera la carga instantánea de plantilla, partidos y ajustes entre vistas. Se purga íntegramente al cerrar sesión.',
          '• Biblioteca offline (`IndexedDB · AMCoachDB` vía Dexie y caché PWA Service Worker): permite consultar y dibujar ejercicios en la pizarra táctica incluso sin cobertura en el campo. Los ejercicios cacheados se limpian al cerrar sesión.',
          '• Preferencia del aviso informativo (`am_cookie_notice_ack_v1`): recuerda que ya has visto este aviso técnico.',
        ],
      },
      {
        title: '3. Gestión y Limpieza en Dispositivos Compartidos',
        paragraphs: [
          'Si compartes tablet u ordenador con otros entrenadores del club, utiliza siempre el botón «Cerrar Sesión» en la barra lateral o en Configuración: AM Manager eliminará automáticamente todas las cachés locales (`localStorage`, `sessionStorage` e `IndexedDB`) almacenadas en el navegador.',
        ],
      },
    ],
  },
};
