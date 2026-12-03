// @build: 2026-11-24 | id: F-02-PACKS-VIA-DATOS | desc: Derivaciones puras para la réplica "Packs de La Vía" con datos reales.
//
// Reglas duras:
// - No recalcula el precio base del pack: lo recibe de `resolverPrecioPackPublico`/`calcularPrecio`.
// - El recargo de sede se suma por sesión (semántica T-103: `recargo × número de sesiones`).
// - No inventa descuentos, sedes ni teóricos; solo lee `recargosSede`, `cursos` y `teoricosCount`.

import { esCursoEquilibrioAvanzado } from '../../utils/rutaAprendizaje.js';
import { formatearMonto } from '../via/viaDatos.js';

export const KM_POR_TIPO = Object.freeze({
  equilibrio: 'KM 0',
  equilibrio_avanzado: 'KM 0',
  basico_auto: 'KM 1',
  basico_sincro: 'KM 1',
  general: 'KM 2',
  otro: 'KM 2',
});

export function kmDeCurso(curso) {
  return KM_POR_TIPO[curso?.tipoCurso] || 'KM 2';
}

export function sesionesDelPack(pack) {
  return Array.isArray(pack?.cursos) ? pack.cursos.filter(Boolean) : [];
}

export function etapasKmDelPack(pack) {
  const presentes = new Set(sesionesDelPack(pack).map(kmDeCurso));
  return ['KM 0', 'KM 1', 'KM 2'].filter((km) => presentes.has(km));
}

export function transmisionDePack(pack) {
  const tipos = sesionesDelPack(pack).map((curso) => curso.tipoCurso);
  if (tipos.includes('basico_sincro') && !tipos.includes('basico_auto')) return 'sincro';
  if (tipos.includes('basico_auto') && !tipos.includes('basico_sincro')) return 'auto';
  return null;
}

export function perfilDePack(pack) {
  return etapasKmDelPack(pack).includes('KM 0') ? 'cero' : 'equilibrio';
}

/**
 * Nivel real de inicio del pack. `avanzado` exige el Método de Equilibrio
 * Avanzado (2 días); `equilibrio` es el Equilibrio de 1 día; `basica` arranca
 * directo en la Básica. No se deduce solo de KM 0: ambos equilibrios son KM 0.
 */
export function incluyeEquilibrioAvanzado(pack) {
  return sesionesDelPack(pack).some((curso) => esCursoEquilibrioAvanzado(curso));
}

export function incluyeEquilibrioEstandar(pack) {
  return sesionesDelPack(pack).some(
    (curso) => kmDeCurso(curso) === 'KM 0' && !esCursoEquilibrioAvanzado(curso)
  );
}

export function nivelDePack(pack) {
  if (incluyeEquilibrioAvanzado(pack)) return 'avanzado';
  if (incluyeEquilibrioEstandar(pack)) return 'equilibrio';
  return 'basica';
}

export function nombreVisiblePack(pack) {
  const nombre = String(pack?.nombre ?? '').trim();
  if (!nombre) return 'Pack de sesiones';
  return nombre.charAt(0).toUpperCase() + nombre.slice(1);
}

export function etiquetaCortaPack(pack) {
  if (pack?.cubreRutaCompleta) return 'Ruta Completa · 3 etapas';
  const claves = etapasKmDelPack(pack);
  const etapas = claves.length;
  if (etapas === 0) return 'Pack de sesiones';
  const desde = claves.includes('KM 0') ? 'Desde Equilibrio' : 'Desde Básica';
  return `${desde} · ${etapas} ${etapas === 1 ? 'etapa' : 'etapas'}`;
}

export function badgePack(pack) {
  if (pack?.cubreRutaCompleta) return 'Ideal desde cero';
  return perfilDePack(pack) === 'cero' ? 'Incluye Equilibrio' : 'Ya tienes equilibrio';
}

export function sedesDePacks(packs = []) {
  const mapa = new Map();
  (Array.isArray(packs) ? packs : []).forEach((pack) => {
    const lista = Array.isArray(pack?.recargosSede) ? pack.recargosSede : [];
    lista.forEach((sede) => {
      if (!sede || typeof sede !== 'object') return;
      const id = String(sede.id ?? '').trim();
      const nombre = typeof sede.nombre === 'string' ? sede.nombre.trim() : '';
      if (!id || !nombre || mapa.has(id)) return;
      mapa.set(id, {
        id,
        nombre,
        recargo: Math.max(0, Number(sede.recargo) || 0),
      });
    });
  });
  return [...mapa.values()];
}

/**
 * Recargo aplicable del pack para una sede. Si el pack declara `recargosSede`,
 * solo esas sedes están permitidas; si no declara ninguna, se asume sin recargo.
 */
export function recargoParaSede(pack, sedeId) {
  const lista = Array.isArray(pack?.recargosSede) ? pack.recargosSede : [];
  if (lista.length === 0) return { permitida: true, recargo: 0 };
  const sede = lista.find((item) => String(item?.id) === String(sedeId));
  if (!sede) return { permitida: false, recargo: 0 };
  return { permitida: true, recargo: Math.max(0, Number(sede.recargo) || 0) };
}

/**
 * Aplica el recargo de sede al total ya calculado. `precio` viene del resolutor real:
 * { base, final, ahorro }. El descuento no cambia; el recargo se suma a base y final.
 */
export function precioConSede({ precio, pack, sedeId }) {
  if (!precio || precio.estado === 'no_disponible') return null;
  const base = Number(precio.base);
  const final = Number(precio.final);
  if (!Number.isFinite(base) || !Number.isFinite(final)) return null;

  const sesiones = sesionesDelPack(pack).length || (Array.isArray(pack?.cursoIds) ? pack.cursoIds.length : 0);
  const { permitida, recargo } = recargoParaSede(pack, sedeId);
  const recargoTotal = recargo * sesiones;
  const baseConSede = base + recargoTotal;
  const finalConSede = final + recargoTotal;
  const ahorro = Number.isFinite(Number(precio.ahorro))
    ? Number(precio.ahorro)
    : Math.max(0, base - final);

  return {
    permitida,
    sesiones,
    recargoPorSesion: recargo,
    recargoTotal,
    base: baseConSede,
    final: finalConSede,
    ahorro,
    porcentajeOff: baseConSede > 0 ? Math.round((ahorro / baseConSede) * 100) : 0,
  };
}

export function recomendacionPack({ packs = [], experiencia = 'cero', transmision = 'auto' }) {
  const lista = (Array.isArray(packs) ? packs : []).filter((pack) => sesionesDelPack(pack).length > 0);
  if (lista.length === 0) return null;

  const conTransmision = lista.filter((pack) => transmisionDePack(pack) === transmision);
  const candidatos = conTransmision.length > 0 ? conTransmision : lista;
  const perfilBuscado = experiencia === 'cero' ? 'cero' : 'equilibrio';

  return (
    candidatos.find((pack) => perfilDePack(pack) === perfilBuscado) ||
    candidatos.find((pack) => perfilDePack(pack) === 'cero') ||
    candidatos[0]
  );
}

// T-193/ERR-124: la recomendacion de packs distingue las tres respuestas:
// nunca-bici -> pack con Equilibrio Avanzado (2 dias); con-bici -> pack con
// Equilibrio de 1 dia; seguro -> pack que arranca en la Basica. Siempre se
// respeta la transmision elegida. Si no hay pack para esa combinacion se
// devuelve null: la vista muestra el aviso y no sustituye por un pack de otro
// nivel.
export function recomendacionPackGuiada({
  packs = [],
  seguroMoto = false,
  bicicleta = null,
  transmision = 'auto',
} = {}) {
  const lista = (Array.isArray(packs) ? packs : []).filter(
    (pack) => sesionesDelPack(pack).length > 0
  );
  if (lista.length === 0) return null;

  const nivel =
    seguroMoto === true ? 'basica' : bicicleta === true ? 'equilibrio' : 'avanzado';
  const hayTransmision = lista.some((pack) => transmisionDePack(pack) === transmision);
  const candidatos = hayTransmision
    ? lista.filter((pack) => transmisionDePack(pack) === transmision)
    : lista;

  if (nivel === 'avanzado') {
    return candidatos.find((pack) => nivelDePack(pack) === 'avanzado') || null;
  }

  const exacto = candidatos.find((pack) => nivelDePack(pack) === nivel);
  if (exacto) return exacto;

  // Seguro: si no hay pack que arranque en Basica, se mantiene el mejor
  // candidato de su transmision. Con-bici no se sube a un pack avanzado.
  if (nivel === 'basica') {
    return candidatos.find((pack) => nivelDePack(pack) === 'equilibrio') || candidatos[0] || null;
  }
  return null;
}

export function motivosPack({ pack = null, calculo = null } = {}) {
  if (!pack) return [];
  const sesiones = sesionesDelPack(pack).length;
  const teoricos =
    Number.isInteger(pack?.teoricosCount) && pack.teoricosCount >= 0
      ? pack.teoricosCount
      : Array.isArray(pack?.cursosTeoricosIncluidos)
        ? pack.cursosTeoricosIncluidos.length
        : 0;

  const motivos = [];
  if (sesiones > 0) {
    motivos.push(
      `${sesiones} ${sesiones === 1 ? 'sesión práctica' : 'sesiones prácticas'} en una sola inscripción`
    );
  }
  const etapas = etapasKmDelPack(pack);
  const incluyeEquilibrio = etapas.includes('KM 0');
  const incluyePractica = etapas.includes('KM 2');
  const incluyeAvanzado = incluyeEquilibrioAvanzado(pack);
  motivos.push(
    incluyeAvanzado
      ? 'Incluye el Equilibrio de 2 días y avanza hasta la práctica'
      : incluyeEquilibrio && incluyePractica
        ? 'Arranca desde Equilibrio y avanza hasta la práctica'
        : incluyeEquilibrio
          ? 'Incluye Equilibrio y tu Básica en una sola inscripción'
          : 'Continúa desde tu Básica y consolida en pista'
  );
  if (teoricos > 0) {
    motivos.push(
      `${teoricos} ${teoricos === 1 ? 'módulo teórico digital incluido' : 'módulos teóricos digitales incluidos'}`
    );
  }
  const ahorro = Number(calculo?.ahorro);
  if (Number.isFinite(ahorro) && ahorro > 0) {
    motivos.push(`Ahorras $${formatearMonto(ahorro)} frente a las sesiones sueltas`);
  }
  return motivos;
}

export function transmisionesDisponibles(packs = []) {
  const tipos = new Set(
    (Array.isArray(packs) ? packs : []).map((pack) => transmisionDePack(pack)).filter(Boolean)
  );
  return [...tipos];
}
