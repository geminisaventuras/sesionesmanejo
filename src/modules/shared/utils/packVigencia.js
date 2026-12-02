// Vigencia de packs: un único criterio para lógica, panel e historial.
// Decisión del Operador (2026-12-01 / ADR-028): 30 días para packs de 3
// sesiones, gracia si la sesión se agendó dentro de la vigencia y aviso
// visible 7 días antes del vencimiento.
export const DIAS_AVISO_PACK = 7;
export const DIAS_GRACIA_PACK = 30;
export const MS_POR_DIA = 24 * 60 * 60 * 1000;

// Acepta Timestamp de Firestore, Date, número (ms) o ISO string.
export function aMsVencimiento(valor) {
  if (valor == null) return 0;
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : 0;
  if (Object.prototype.toString.call(valor) === '[object Date]') {
    const ms = valor.getTime();
    return Number.isFinite(ms) ? ms : 0;
  }
  if (typeof valor?.toMillis === 'function') {
    const ms = valor.toMillis();
    return Number.isFinite(ms) ? ms : 0;
  }
  if (typeof valor?.toDate === 'function') {
    const ms = valor.toDate()?.getTime?.();
    return Number.isFinite(ms) ? ms : 0;
  }
  if (typeof valor === 'string') {
    const ms = new Date(valor).getTime();
    return Number.isFinite(ms) ? ms : 0;
  }
  return 0;
}

function tipoFecha(valor) {
  return Object.prototype.toString.call(valor) === '[object Date]' ? 'date' : 'otro';
}

// La gracia no altera el vencimiento contractual: vive en `graciaHasta`.
// La fecha efectiva es la mayor de ambas.
export function vencimientoEfectivoMs(pack) {
  const vencimiento = aMsVencimiento(pack?.vencimiento);
  const gracia = aMsVencimiento(pack?.graciaHasta);
  return Math.max(vencimiento, gracia);
}

export function diasHastaVencimiento(pack, ahoraMs = Date.now()) {
  const vencimiento = vencimientoEfectivoMs(pack);
  if (!vencimiento) return null;
  return Math.ceil((vencimiento - ahoraMs) / MS_POR_DIA);
}

/**
 * Estado de vigencia solo para packs pagados y no terminales.
 * Devuelve: sin_vencimiento | vigente | por_vencer | vencido | no_aplica
 */
export function estadoVigenciaPack(pack, ahoraMs = Date.now()) {
  if (!pack) return 'no_aplica';
  if (pack.estadoPago !== 'Aprobado') return 'no_aplica';
  if (pack.estado === 'completado' || pack.estado === 'cancelado') return 'no_aplica';
  const vencimiento = vencimientoEfectivoMs(pack);
  if (!vencimiento) return 'sin_vencimiento';
  if (vencimiento <= ahoraMs) return 'vencido';
  const dias = Math.ceil((vencimiento - ahoraMs) / MS_POR_DIA);
  if (dias <= DIAS_AVISO_PACK) return 'por_vencer';
  return 'vigente';
}

// Texto y tono listos para badge/banner (sin lógica duplicada en las vistas).
export function etiquetaVigenciaPack(pack, ahoraMs = Date.now()) {
  const estado = estadoVigenciaPack(pack, ahoraMs);
  const dias = diasHastaVencimiento(pack, ahoraMs);
  if (estado === 'vencido') {
    return {
      estado,
      texto: 'Vencido',
      detalle: 'El pack venció. Contacta a soporte para revisar tus sesiones.',
      tono: 'rose'
    };
  }
  if (estado === 'por_vencer') {
    return {
      estado,
      texto: `Por vencer (${dias} ${dias === 1 ? 'día' : 'días'})`,
      detalle: 'Agenda tus sesiones pendientes antes del vencimiento.',
      tono: 'amber'
    };
  }
  if (estado === 'vigente') {
    return {
      estado,
      texto: `Vigente (${dias} ${dias === 1 ? 'día' : 'días'})`,
      detalle: 'Tienes tiempo para completar tu pack.',
      tono: 'emerald'
    };
  }
  if (estado === 'sin_vencimiento') {
    return { estado, texto: 'Sin vencimiento', detalle: '', tono: 'gray' };
  }
  return { estado, texto: '', detalle: '', tono: 'gray' };
}

// Gracia: la sesión se agendó dentro de la vigencia y además cae después del
// vencimiento. `agendadoEnMs` es el createdAt de la reserva hija; `fechasSesionMs`
// son las fechas efectivas de la sesión. Sin sesión posterior al vencimiento no
// hay gracia (evita regalar vigencia por completar meses después).
export function debeDarGraciaPorVencimiento({ agendadoEnMs, vencimientoMs, fechasSesionMs = [] } = {}) {
  const agendado = Number(agendadoEnMs) || 0;
  const vencimiento = Number(vencimientoMs) || 0;
  if (!agendado || !vencimiento) return false;
  if (agendado > vencimiento) return false;
  const fechas = Array.isArray(fechasSesionMs) ? fechasSesionMs : [fechasSesionMs];
  return fechas.some((fecha) => Number(fecha) > vencimiento);
}

export function calcularGraciaHastaMs(ahoraMs = Date.now(), dias = DIAS_GRACIA_PACK) {
  const base = Number(ahoraMs) || Date.now();
  const d = Number(dias) > 0 ? Number(dias) : DIAS_GRACIA_PACK;
  return base + d * MS_POR_DIA;
}

// Etiqueta corta para listas de admin/historial.
export function formatearVencimientoCorto(pack) {
  const ms = vencimientoEfectivoMs(pack);
  if (!ms) return '';
  return new Date(ms).toLocaleDateString('es-VE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}
