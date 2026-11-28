// @build: 2026-11-28 | id: T-055 | desc: Plan de lock del slot destino y helpers puros para la reprogramación admin.
import { construirLocksPorSlot } from '../../inscripcion/utils/solapamientoHelpers.js';

const MENSAJE_GENERICO = 'No pudimos bloquear el horario destino. Intenta de nuevo.';

// Mensajes específicos por código de LockService.crearLock. Nunca exponen PII.
const MENSAJES_LOCK = {
  'lock-owner-mismatch': 'El horario destino acaba de ser tomado por otro usuario. Elige otro bloque o intenta de nuevo.',
  'lock-own-active': 'Ya hay una reprogramación en curso para ese horario. Espera unos minutos e intenta de nuevo.',
  'lock-write-denied': MENSAJE_GENERICO,
  'permission-denied': MENSAJE_GENERICO,
  'missing-fields': 'No pudimos bloquear el horario destino: faltan datos del bloque.',
  'lock-invalid': 'El bloqueo no cubre los dos días de la sesión. Intenta de nuevo.'
};

const motoDestino = (reserva) => {
  if (reserva?.traeMoto === 'Sí') return null;
  return reserva?.motoAsignadaId || null;
};

/**
 * T-055: construye el plan de exclusión del slot destino.
 *
 * Devuelve `null` si faltan datos mínimos, para que el llamador aborte
 * (fail-closed) en lugar de escribir sin lock.
 *
 * `metadata` es el contrato de LockService.crearLock; `fechas`/`horaId`/`motoId`
 * son la entrada de `detectarConflictosReprogramacion` sobre la ocupación fresca.
 */
export function planificarLockReprogramacion({ reserva, modo, destino = {} } = {}) {
  if (!reserva?.id || !reserva?.instructorId) return null;
  const lockId = `reprog_${reserva.id}`;

  if (modo === 'reponer_d2') {
    const { nuevaFecha2, horaIdReposicion, motoReposicionId } = destino;
    if (!reserva.fecha || !reserva.horaId || !nuevaFecha2 || !horaIdReposicion) return null;

    const motoId = reserva.traeMoto === 'Sí'
      ? null
      : (motoReposicionId || reserva.motoAsignadaId || null);

    return {
      lockId,
      metadata: {
        fecha: reserva.fecha,
        horaId: reserva.horaId,
        fecha2: nuevaFecha2,
        horaId2: horaIdReposicion,
        instructorId: reserva.instructorId,
        motoAsignadaId: motoId
      },
      fechas: [nuevaFecha2],
      horaId: horaIdReposicion,
      motoId
    };
  }

  if (modo === 'cambio_total') {
    const { nuevaFecha, nuevaFecha2, nuevoHoraId } = destino;
    if (!nuevaFecha || !nuevoHoraId) return null;

    const motoId = motoDestino(reserva);

    return {
      lockId,
      metadata: {
        fecha: nuevaFecha,
        horaId: nuevoHoraId,
        fecha2: nuevaFecha2 || null,
        horaId2: nuevoHoraId,
        instructorId: reserva.instructorId,
        motoAsignadaId: motoId
      },
      fechas: [nuevaFecha, nuevaFecha2].filter(Boolean),
      horaId: nuevoHoraId,
      motoId
    };
  }

  return null;
}

/**
 * IDs que crearLock va a escribir (principal + deterministas por recurso).
 * El batch de reprogramación NO debe borrarlos: la liberación se hace en
 * `finally` para que cubra éxito y error.
 */
export function lockIdsDelPlan(plan) {
  if (!plan?.lockId || !plan?.metadata) return [];
  return construirLocksPorSlot({ lockId: plan.lockId, ...plan.metadata }).map(item => item.id);
}

/**
 * Une las respuestas de las consultas a `ocupacionConfirmada` (por `fecha` y
 * por `fecha2`), deduplicando por id. Puras: recibe arreglos de documentos.
 */
export function combinarOcupacionFresca(fuentes = []) {
  const vistos = new Set();
  const resultado = [];
  for (const lista of fuentes || []) {
    for (const doc of lista || []) {
      if (!doc || doc.id == null) continue;
      const id = String(doc.id);
      if (vistos.has(id)) continue;
      vistos.add(id);
      resultado.push(doc);
    }
  }
  return resultado;
}

/**
 * Conflicto acotado para la auditoría del bloqueo (campos de la whitelist de
 * ReprogramacionAuditService). `tipo`: `lock` para fallo de exclusión,
 * `ocupacion` para fallo al leer la ocupación fresca.
 */
export function conflictoLockReprogramacion(plan, tipo = 'lock') {
  return [{
    tipo,
    fecha: plan?.fechas?.[0] ?? null,
    horaId: plan?.horaId ?? null,
    instructorId: plan?.metadata?.instructorId ?? null,
    motoId: plan?.motoId ?? null
  }];
}

export function mensajeLockReprogramacion(error) {
  const codigo = typeof error?.code === 'string' ? error.code : '';
  return MENSAJES_LOCK[codigo] || MENSAJE_GENERICO;
}
