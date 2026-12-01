// @build: 2026-12-01 | id: ERR-118-AVAIL-D2-REPROG | desc: Cache de ocupación del paso 3 usando hora/moto efectivas de D2 (horaIdReposicion/motoReposicionId).
import { ESTADOS_OCUPAN, getHoraIdOcupacion, getMotoIdOcupacion } from '../../shared/utils/reservaHelpers.js';
import { filtrarLocksDeOtros } from './locksHelpers.js';
import { traeMotoPropia } from './solapamientoHelpers.js';

/**
 * Construye el cache de recursos ocupados que consume `calcularDisponibilidadBloque`.
 *
 * ERR-118: para cada fecha de la reserva (D1 y D2) se usa la hora y la moto
 * efectivas con `getHoraIdOcupacion`/`getMotoIdOcupacion`. Un D2 reprogramado
 * ocupa su bloque/hora y su moto de reposición, no los originales de D1.
 */
export function construirOcupacionCache({ ocupacionConfirmada = [], activeLocks = [], currentUserId = null } = {}) {
  const cache = {
    instructores: {},
    motos: {},
    instructoresReservas: {},
    motosReservas: {},
  };

  const reservasDeOtros = (ocupacionConfirmada || []).filter(r => r && r.userId !== currentUserId);

  reservasDeOtros.forEach(r => {
    if (!ESTADOS_OCUPAN.includes(r.estadoPago)) return;

    [r.fecha, r.fecha2].filter(Boolean).forEach(f => {
      const horaId = getHoraIdOcupacion(r, f);
      if (!horaId) return;

      if (r.instructorId) {
        const key = `${f}_${horaId}_${r.instructorId}`;
        cache.instructores[key] = true;
        cache.instructoresReservas[key] = true;
      }

      if (!traeMotoPropia(r.traeMoto)) {
        const motoId = getMotoIdOcupacion(r, f);
        if (motoId) {
          const key = `${f}_${horaId}_${motoId}`;
          cache.motos[key] = true;
          cache.motosReservas[key] = true;
        }
      }
    });
  });

  filtrarLocksDeOtros(activeLocks, currentUserId).forEach(lock => {
    if (!lock || !lock.fecha || !lock.horaId) return;
    if (lock.instructorId) {
      cache.instructores[`${lock.fecha}_${lock.horaId}_${lock.instructorId}`] = true;
    }
    if (lock.motoAsignadaId) {
      cache.motos[`${lock.fecha}_${lock.horaId}_${lock.motoAsignadaId}`] = true;
    }
  });

  return cache;
}
