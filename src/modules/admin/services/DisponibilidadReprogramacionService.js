// @build: 2026-12-01 | id: FT-097 | desc: Lectura fresca por rango para la búsqueda de próxima disponibilidad (sin limit 100).
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../../firebase';
import { combinarOcupacionFresca } from '../utils/reprogramacionLock.js';
import {
  buscarProximaDisponibilidad,
  LIMITE_BUSQUEDA_DIAS,
  sumarDias
} from '../utils/disponibilidadReprogramacion.js';

const leerOcupacionPorCampo = async (campo, desde, hasta) => {
  const base = collection(db, 'ocupacionConfirmada');
  const snapshot = await getDocs(
    query(base, where(campo, '>=', desde), where(campo, '<=', hasta))
  );
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export async function leerOcupacionRango(desde, hasta) {
  if (!desde || !hasta) return [];
  const [porFecha, porFecha2] = await Promise.all([
    leerOcupacionPorCampo('fecha', desde, hasta),
    leerOcupacionPorCampo('fecha2', desde, hasta)
  ]);
  return combinarOcupacionFresca([porFecha, porFecha2]);
}

export async function leerBloqueosProveedorRango(desde, hasta) {
  if (!desde || !hasta) return [];
  const base = collection(db, 'bloqueosGlobales');
  const snapshot = await getDocs(
    query(base, where('fecha', '>=', desde), where('fecha', '<=', hasta))
  );
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

/**
 * Búsqueda de próxima disponibilidad con ocupación y bloqueos frescos.
 * Solo sugiere; la validación final sigue ocurriendo en AdminReservaDetalle
 * con lock + ocupación fresca antes de escribir.
 */
export async function buscarProximaDisponibilidadFresca(args = {}) {
  const { desde, limiteDias = LIMITE_BUSQUEDA_DIAS } = args;
  if (!desde) return null;

  const hasta = sumarDias(desde, Number(limiteDias || LIMITE_BUSQUEDA_DIAS) + 2);
  const [ocupacionConfirmada, bloqueosProveedor] = await Promise.all([
    leerOcupacionRango(desde, hasta),
    leerBloqueosProveedorRango(desde, hasta)
  ]);

  return buscarProximaDisponibilidad({
    ...args,
    ocupacionConfirmada,
    bloqueosProveedor
  });
}
