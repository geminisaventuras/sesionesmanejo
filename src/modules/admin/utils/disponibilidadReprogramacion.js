// @build: 2026-12-01 | id: FT-097 | desc: Helpers puros de disponibilidad para reprogramación (D2 editable, causas y búsqueda).
import { afectaFechaAdmin, afectaHorarioAdmin, afectaProveedor } from '../../shared/utils/bloqueosHelpers.js';
import { isPastBlock } from '../../shared/utils/reservaHelpers.js';
import { detectarConflictosReprogramacion } from './reprogramacionConflictos.js';

export const LIMITE_BUSQUEDA_DIAS = 60;

/**
 * Suma días a una fecha 'YYYY-MM-DD' usando mediodía local para evitar saltos
 * de zona horaria. Devuelve '' si la fecha no es válida.
 */
export function sumarDias(fecha, dias) {
  if (!fecha) return '';
  const base = new Date(`${fecha}T12:00:00`);
  if (Number.isNaN(base.getTime())) return '';
  base.setDate(base.getDate() + Number(dias || 0));
  return base.toISOString().slice(0, 10);
}

const bloqueoAdminDetalle = (bloqueo, fecha) => {
  const rango = bloqueo.fechaFin && bloqueo.fechaFin !== bloqueo.fechaInicio
    ? `${bloqueo.fechaInicio} a ${bloqueo.fechaFin}`
    : (bloqueo.fechaInicio || fecha);
  const alcance = bloqueo.todoElDia
    ? 'todo el día'
    : `bloques ${(bloqueo.horarios || []).join(', ') || 'seleccionados'}`;
  return `Sede bloqueada (${rango}, ${alcance}).${bloqueo.motivo ? ` Motivo: ${bloqueo.motivo}` : ''}`;
};

/**
 * Analiza una fecha + bloque candidatos y devuelve las causas concretas de
 * no disponibilidad. Puro: recibe bloqueos, ocupación y `hoy` ya cargados.
 *
 * Causas: `sede`, `proveedor`, `instructor`, `moto`, `horario_pasado`.
 * No expone nombres de clientes; solo IDs internos de recurso/reserva.
 */
export function analizarFechaReprogramacion({
  fecha,
  horaId,
  horaLabel,
  reserva,
  motoId = null,
  motoProveedorId = null,
  ocupacionConfirmada = [],
  bloqueosAdmin = [],
  bloqueosProveedor = [],
  hoy,
  ahora,
  excluirReservaId
} = {}) {
  const causas = [];
  if (!fecha || !horaId) return { disponible: false, causas };

  if (hoy && fecha < hoy) {
    causas.push({
      tipo: 'horario_pasado',
      fecha,
      detalle: `La fecha ${fecha} ya pasó.`
    });
  } else if (hoy && isPastBlock(fecha, horaLabel, hoy, ahora)) {
    causas.push({
      tipo: 'horario_pasado',
      fecha,
      detalle: `El bloque ${horaLabel || horaId} ya pasó el ${fecha}.`
    });
  }

  for (const bloqueo of bloqueosAdmin || []) {
    if (!afectaHorarioAdmin(bloqueo, horaId)) continue;
    if (!afectaFechaAdmin(bloqueo, fecha, reserva?.sedeId)) continue;
    causas.push({
      tipo: 'sede',
      fecha,
      recursoId: bloqueo.sedeId || reserva?.sedeId || null,
      motivo: bloqueo.motivo || '',
      detalle: bloqueoAdminDetalle(bloqueo, fecha)
    });
  }

  for (const bloqueo of bloqueosProveedor || []) {
    if (!afectaProveedor(bloqueo, motoId, fecha, horaLabel, motoProveedorId)) continue;
    const rango = `${bloqueo.horaInicio || '00:00'} a ${bloqueo.horaFin || '23:59'}`;
    causas.push({
      tipo: 'proveedor',
      fecha,
      recursoId: bloqueo.motoId || motoId,
      motivo: bloqueo.motivo || '',
      detalle: `Moto bloqueada por el proveedor (${rango}).${bloqueo.motivo ? ` Motivo: ${bloqueo.motivo}` : ''}`
    });
  }

  if (reserva) {
    const resultado = detectarConflictosReprogramacion({
      reserva,
      ocupacionConfirmada,
      fechas: [fecha],
      horaId,
      instructorId: reserva.instructorId,
      motoId,
      excluirReservaId: excluirReservaId ?? reserva.id
    });
    for (const conflicto of resultado.conflictos) {
      causas.push({
        tipo: conflicto.tipo,
        fecha,
        recursoId: conflicto.tipo === 'instructor' ? conflicto.instructorId : conflicto.motoId,
        reservaId: conflicto.reservaId ?? null,
        detalle: conflicto.tipo === 'instructor'
          ? `Tutor ocupado en ${horaLabel || horaId}${conflicto.reservaId ? ` (reserva ${conflicto.reservaId})` : ''}.`
          : `Moto ocupada en ${horaLabel || horaId}${conflicto.reservaId ? ` (reserva ${conflicto.reservaId})` : ''}.`
      });
    }
  }

  // Deduplica causas idénticas (mismo tipo, fecha y detalle).
  const vistas = new Set();
  const unicas = causas.filter((causa) => {
    const clave = `${causa.tipo}|${causa.fecha}|${causa.detalle}`;
    if (vistas.has(clave)) return false;
    vistas.add(clave);
    return true;
  });

  return { disponible: unicas.length === 0, causas: unicas };
}

/**
 * Busca la próxima disponibilidad desde `desde`.
 *
 * - `modo: 'pareja'`: dos días consecutivos libres (D1 y D1+1).
 * - `modo: 'd2'`: una sola fecha libre para D2.
 *
 * Solo sugiere: no aplica fechas ni escribe nada. Recibe la misma forma de
 * entradas que `analizarFechaReprogramacion`.
 */
export function buscarProximaDisponibilidad({
  modo = 'd2',
  desde,
  limiteDias = LIMITE_BUSQUEDA_DIAS,
  ...resto
} = {}) {
  if (!desde) return null;
  const limite = Math.max(1, Number(limiteDias) || LIMITE_BUSQUEDA_DIAS);

  const hoy = resto.hoy;

  if (modo === 'pareja') {
    for (let i = 0; i <= limite; i += 1) {
      const fecha = sumarDias(desde, i);
      if (!fecha) continue;
      if (hoy && fecha < hoy) continue;
      const fecha2 = sumarDias(fecha, 1);
      const primero = analizarFechaReprogramacion({ ...resto, fecha });
      if (!primero.disponible) continue;
      const segundo = analizarFechaReprogramacion({ ...resto, fecha: fecha2 });
      if (segundo.disponible) return { fecha, fecha2 };
    }
    return null;
  }

  for (let i = 0; i <= limite; i += 1) {
    const fecha2 = sumarDias(desde, i);
    if (!fecha2) continue;
    if (hoy && fecha2 < hoy) continue;
    const resultado = analizarFechaReprogramacion({ ...resto, fecha: fecha2 });
    if (resultado.disponible) return { fecha2 };
  }
  return null;
}
