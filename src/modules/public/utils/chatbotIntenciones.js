// Chatbot v2 - fase 0 (orquestador determinista de intenciones + contrato de respuesta).
//
// Reglas de diseno:
// - No inventa precios, permisos, deudas ni politicas: las respuestas locales solo
//   saludan, orientan y enlazan a paginas publicas de la allowlist. Lo especifico
//   lo responde el Worker con la base de conocimiento (KB).
// - Funciones puras (sin red, sin Firestore, sin import.meta) para que corran igual
//   en el navegador y en `node --test`.
// - La intencion se usa para: responder saludo/ayuda sin gastar IA, elegir quick
//   replies y diferenciar los estados de error. No reemplaza la validacion del Worker.

export const INTENCIONES = Object.freeze({
  SALUDO: 'saludo',
  AYUDA: 'ayuda',
  CATALOGO: 'catalogo',
  PRECIOS: 'precios',
  SEDES: 'sedes',
  HORARIOS: 'horarios',
  REQUISITOS: 'requisitos',
  PAGOS: 'pagos',
  CANCELACION: 'cancelacion',
  REPROGRAMACION: 'reprogramacion',
  MOVILIDAD: 'movilidad',
  TEORICOS: 'teoricos',
  RUTA: 'ruta',
  AGENDAR: 'agendar',
  HUMANO: 'humano',
  DESCONOCIDO: 'desconocido',
});

export const SUGERENCIAS_INICIALES = Object.freeze([
  'Agendar una sesión',
  'Packs y precios',
  'Sedes y horarios',
  'Requisitos para empezar',
  'Como son las sesiones',
]);

// Orden de mayor a menor especificidad: gana la primera regla que coincide.
const REGLAS = Object.freeze([
  {
    id: INTENCIONES.HUMANO,
    patrones: [/\bhablar con (una )?persona\b/, /\bhumano\b/, /\bagente\b/, /\bwhatsapp\b/, /\bnumero de contacto\b/, /\bcontacto\b/],
  },
  {
    id: INTENCIONES.AGENDAR,
    patrones: [/\bagendar\b/, /\breservar\b/, /\binscribi/, /\bcita\b/, /\bquiero (una )?sesion\b/, /\bcomo (agendo|reservo|me inscribo)\b/],
  },
  {
    id: INTENCIONES.CANCELACION,
    patrones: [/\bcancel/, /\breembolso\b/, /\bdevolucion\b/, /\banular\b/],
  },
  {
    id: INTENCIONES.REPROGRAMACION,
    patrones: [/\breprogram/, /\bcambiar (la )?(fecha|hora|sesion)\b/, /\bmover (la )?(fecha|hora|sesion)\b/],
  },
  {
    id: INTENCIONES.PAGOS,
    patrones: [/\bpago movil\b/, /\btransferencia\b/, /\befectivo\b/, /\bdivisas?\b/, /\bbolivares?\b/, /\bbcv\b/, /\btasa\b/, /\bformas? de pago\b/, /\bcomo pago\b/],
  },
  {
    id: INTENCIONES.MOVILIDAD,
    patrones: [/\bmovilidad\b/, /\bbuscar(me)? (la )?moto\b/, /\btraslado\b/, /\brecoger\b/, /\bdomicilio\b/],
  },
  {
    id: INTENCIONES.REQUISITOS,
    patrones: [/\brequisitos?\b/, /\bque necesito\b/, /\bindumentaria\b/, /\bque (debo )?llevar\b/, /\bcedula\b/, /\bmenores?\b/, /\bautorizacion\b/, /\bsalud\b/, /\bguantes\b/, /\bcasco\b/],
  },
  {
    id: INTENCIONES.TEORICOS,
    patrones: [/\bteoricos?\b/, /\baula\b/, /\bquiz\b/, /\bmodulos?\b/, /\bvirtual\b/, /\breto vial\b/, /\bemulador/],
  },
  {
    id: INTENCIONES.RUTA,
    patrones: [/\bnunca he manejado\b/, /\bno se manejar\b/, /\bequilibrio\b/, /\bclinica\b/, /\bautomatica\b/, /\bsincronica\b/, /\bpor donde empiezo\b/, /\bque sesion (me )?conviene\b/, /\bruta de aprendizaje\b/],
  },
  {
    id: INTENCIONES.PRECIOS,
    patrones: [/\bprecios?\b/, /\bcuanto (cuesta|vale|sale)\b/, /\bcuesta\b/, /\btarifas?\b/, /\bcostos?\b/, /\bmonto\b/, /\bdescuento/],
  },
  {
    id: INTENCIONES.SEDES,
    patrones: [/\bsedes?\b/, /\bdonde (queda|quedan|estan|es)\b/, /\bubicacion\b/, /\bdireccion\b/, /\bcaracas\b/, /\bguarenas\b/, /\bmontalban\b/, /\bucv\b/, /\bvilla panamericana\b/],
  },
  {
    id: INTENCIONES.HORARIOS,
    patrones: [/\bhorarios?\b/, /\bque hora/, /\bcuando (hay|puedo|abren)\b/, /\bdisponibilidad\b/, /\bagenda\b/, /\bcupos?\b/, /\bfechas?\b/],
  },
  {
    id: INTENCIONES.CATALOGO,
    patrones: [/\bpacks?\b/, /\bsesiones?\b/, /\bcursos?\b/, /\bque ofrecen\b/, /\bopciones\b/, /\bservicios?\b/],
  },
  {
    id: INTENCIONES.SALUDO,
    patrones: [/^(hola|buenas|buen dia|buenas tardes|buenas noches|hey|saludos|que tal)\b/],
  },
  {
    id: INTENCIONES.AYUDA,
    patrones: [/\bque puedes hacer\b/, /\bque sabes\b/, /\bayuda\b/, /\bcomo funciona\b/, /\ben que me puedes ayudar\b/],
  },
]);

const QUICK_REPLIES = Object.freeze({
  [INTENCIONES.SALUDO]: SUGERENCIAS_INICIALES,
  [INTENCIONES.AYUDA]: SUGERENCIAS_INICIALES,
  [INTENCIONES.CATALOGO]: ['Packs', 'Sesiones', 'Teoricos', 'Requisitos'],
  [INTENCIONES.PRECIOS]: ['Ver packs', 'Ver sesiones', 'Requisitos', 'Hablar con una persona'],
  [INTENCIONES.SEDES]: ['Ver sedes y horarios', 'Como llegar', 'Reprogramar', 'Hablar con una persona'],
  [INTENCIONES.HORARIOS]: ['Ver disponibilidad', 'Sedes', 'Reprogramar', 'Hablar con una persona'],
  [INTENCIONES.REQUISITOS]: ['Que debo llevar', 'Menores de edad', 'Ver sesiones', 'Hablar con una persona'],
  [INTENCIONES.PAGOS]: ['Formas de pago', 'Tasa BCV', 'Estado de mi pago', 'Hablar con una persona'],
  [INTENCIONES.CANCELACION]: ['Politica de cancelacion', 'Reprogramar', 'Hablar con una persona'],
  [INTENCIONES.REPROGRAMACION]: ['Reprogramar mi sesion', 'Politica de cancelacion', 'Hablar con una persona'],
  [INTENCIONES.MOVILIDAD]: ['Como funciona la movilidad', 'Recargo por distancia', 'Ver sesiones', 'Hablar con una persona'],
  [INTENCIONES.TEORICOS]: ['Cursos teoricos', 'Reto Vial', 'Emuladores', 'Ver sesiones'],
  [INTENCIONES.RUTA]: ['Clinica de Equilibrio', 'Moto Automatica', 'Moto Sincronica', 'Ver precios'],
  [INTENCIONES.AGENDAR]: ['Sesión de manejo', 'Pack de sesiones', 'Curso teórico', 'Hablar con una persona'],
  [INTENCIONES.HUMANO]: ['Escribir por WhatsApp', 'Ver packs', 'Ver sesiones'],
  [INTENCIONES.DESCONOCIDO]: ['Packs y precios', 'Sedes y horarios', 'Requisitos', 'Hablar con una persona'],
});

const MENSAJES_ERROR = Object.freeze({
  sin_conexion: 'Parece que no hay conexion. Revisa tu internet e intenta de nuevo.',
  limite: 'Recibi muchos mensajes seguidos. Espera un momento y vuelve a intentarlo.',
  error_servidor: 'El asistente no esta disponible en este momento. Puedes reintentar o escribirnos por WhatsApp.',
  error_solicitud: 'No pude procesar tu mensaje. Revisa el texto e intenta de nuevo.',
  error_generico: 'No pude responder ahora. Intenta de nuevo o escribenos por WhatsApp.',
});

const ETIQUETAS_FUENTE = Object.freeze({
  kb: 'Base de conocimiento',
  ia: 'Asistente IA',
  guia: 'Guia Motoapp',
});

/** Normaliza el texto para comparar sin acentos, mayusculas ni signos. */
export function normalizarTextoChat(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Detecta la intencion principal de un mensaje.
 * @returns {{id:string, confianza:number, coincidencias:number}}
 */
export function detectarIntencion(texto) {
  const normalizado = normalizarTextoChat(texto);
  if (!normalizado) return { id: INTENCIONES.DESCONOCIDO, confianza: 0, coincidencias: 0 };
  for (const regla of REGLAS) {
    const coincidencias = regla.patrones.reduce((total, patron) => total + (patron.test(normalizado) ? 1 : 0), 0);
    if (coincidencias > 0) {
      return {
        id: regla.id,
        confianza: Math.min(1, 0.5 + coincidencias * 0.25),
        coincidencias,
      };
    }
  }
  return { id: INTENCIONES.DESCONOCIDO, confianza: 0, coincidencias: 0 };
}

/** Quick replies segun la intencion; siempre devuelve una copia mutable y acotada. */
export function quickRepliesPara(intencion) {
  return [...(QUICK_REPLIES[intencion] || QUICK_REPLIES[INTENCIONES.DESCONOCIDO])].slice(0, 5);
}

/**
 * Respuesta local sin red. Solo saludo y ayuda; el resto se delega al Worker.
 * @returns {{delegar:false, texto:string, fuente:'guia', quickReplies:string[]}|{delegar:true}}
 */
export function resolverLocal(intencion, { nombre = '' } = {}) {
  if (intencion === INTENCIONES.SALUDO) {
    const corto = String(nombre ?? '').trim().split(/\s+/)[0] || '';
    return {
      delegar: false,
      texto: `Hola${corto ? `, ${corto}` : ''}. Soy el asistente de Motoapp. Te ayudo con packs, precios, sedes, requisitos y como empezar. Que quieres saber?`,
      fuente: 'guia',
      quickReplies: quickRepliesPara(INTENCIONES.SALUDO),
    };
  }
  if (intencion === INTENCIONES.AYUDA) {
    return {
      delegar: false,
      texto: 'Puedo orientarte con packs y precios, sedes y horarios, requisitos, formas de pago, movilidad, teoricos y como empezar. Si tu caso es concreto (pago, reembolso, cambio o datos personales), te paso con una persona por WhatsApp. Por donde empezamos?',
      fuente: 'guia',
      quickReplies: quickRepliesPara(INTENCIONES.AYUDA),
    };
  }
  return { delegar: true };
}

/** Estado normalizado de una respuesta del cliente `preguntarAsistente`. */
export function estadoDesdeResultado(resultado = {}) {
  if (resultado?.ok) return 'ok';
  const motivo = String(resultado?.motivo || '');
  if (motivo === 'sin_conexion' || motivo === 'sin_conexión') return 'sin_conexion';
  if (motivo === 'limite' || motivo === 'http_429') return 'limite';
  if (/^http_5\d\d$/.test(motivo)) return 'error_servidor';
  if (/^http_4\d\d$/.test(motivo)) return 'error_solicitud';
  return 'error_generico';
}

export function esErrorReintentable(estado) {
  return estado === 'sin_conexion' || estado === 'limite' || estado === 'error_servidor' || estado === 'error_generico';
}

export function mensajeError(estado) {
  return MENSAJES_ERROR[estado] || MENSAJES_ERROR.error_generico;
}

export function etiquetaFuente(fuente) {
  return ETIQUETAS_FUENTE[fuente] || null;
}

/** Hora corta y estable para mostrar "actualizado"; vacia si la fecha no es valida. */
export function formatearActualizado(iso) {
  if (!iso) return '';
  const fecha = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  return fecha.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
}

/**
 * Convierte la respuesta cruda del Worker (o local) en el mensaje que pinta la UI.
 * Contrato: {rol, texto, fuente, actualizadoEn, estado, quickReplies, whatsapp, motivo, reintentable}.
 */
export function normalizarRespuesta({ resultado = {}, intencion = INTENCIONES.DESCONOCIDO, ahora = new Date().toISOString() } = {}) {
  const estado = estadoDesdeResultado(resultado);
  if (estado === 'ok') {
    const texto = String(resultado?.respuesta || '').trim() || 'No pude generar una respuesta. Intenta de nuevo.';
    const fuente = ['kb', 'ia'].includes(resultado?.fuente) ? resultado.fuente : 'guia';
    const sugeridas = Array.isArray(resultado?.quickReplies)
      ? resultado.quickReplies.map((item) => String(item ?? '').trim()).filter(Boolean).slice(0, 5)
      : [];
    return {
      rol: 'bot',
      texto,
      fuente,
      actualizadoEn: resultado?.actualizadoEn || ahora,
      estado,
      quickReplies: sugeridas.length ? sugeridas : quickRepliesPara(intencion),
      whatsapp: resultado?.derivarWhatsapp ? (resultado?.whatsappUrl || null) : null,
      motivo: resultado?.motivo || null,
      reintentable: false,
      wizard: resultado?.wizard || null,
      accion: resultado?.accion || null,
    };
  }
  return {
    rol: 'bot',
    texto: String(resultado?.respuesta || '').trim() || mensajeError(estado),
    fuente: null,
    actualizadoEn: ahora,
    estado,
    quickReplies: [],
    whatsapp: resultado?.derivarWhatsapp ? (resultado?.whatsappUrl || null) : null,
    motivo: resultado?.motivo || null,
    reintentable: esErrorReintentable(estado),
    wizard: resultado?.wizard || null,
    accion: resultado?.accion || null,
  };
}
