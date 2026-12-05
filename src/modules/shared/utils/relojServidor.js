/**
 * Reloj anclado al servidor.
 *
 * Las reglas de Firestore validan `expiresAt` de los locks contra
 * `request.time` (hora del servidor). Si el reloj del dispositivo está
 * desfasado, un lock perfectamente válido puede caer fuera de la ventana
 * permitida y la escritura se rechaza con `permission-denied` (el usuario ve
 * "No pudimos separar el horario").
 *
 * Este helper mide el desfase contra el encabezado `Date` de una respuesta
 * HTTP del propio origen y lo cachea por sesión. Se usa solo como corrección
 * cuando el desfase es significativo; un dispositivo en hora conserva el
 * cálculo original.
 */

// Desfase por debajo de este umbral se considera reloj en hora (no se corrige).
const UMBRAL_DESFASE_MS = 90 * 1000;
// Un desfase mayor a esto es implausible/caché corrupta: se descarta.
const MAX_DESFASE_MS = 6 * 60 * 60 * 1000;

let offsetCache = null;

/** Reinicia la caché (para pruebas o tras un cambio de sesión). */
export function reiniciarOffsetServidor() {
  offsetCache = null;
}

/**
 * Devuelve el desfase servidor-cliente en ms (servidor - cliente), o 0 si no
 * se puede medir. Cacheado: la primera llamada hace el fetch.
 */
export async function obtenerOffsetServidor() {
  if (offsetCache !== null) return offsetCache;
  offsetCache = 0;
  try {
    if (typeof fetch !== 'function' || typeof location === 'undefined' || !location.origin) {
      return offsetCache;
    }
    // Query de cache-busting: evita que un proxy o el service worker sirva un
    // encabezado `Date` viejo.
    const url = `${location.origin}/?__reloj=${Date.now()}`;
    const res = await fetch(url, { method: 'HEAD', cache: 'no-store', redirect: 'follow' });
    const header = res?.headers?.get?.('date');
    const serverMs = header ? Date.parse(header) : NaN;
    if (Number.isFinite(serverMs)) {
      const desfase = serverMs - Date.now();
      if (Math.abs(desfase) <= MAX_DESFASE_MS) offsetCache = desfase;
    }
  } catch {
    offsetCache = 0;
  }
  return offsetCache;
}

/**
 * Hora actual corregida por el servidor. Si el dispositivo está en hora
 * (desfase < 90 s) devuelve `Date.now()` sin tocar el comportamiento previo.
 */
export async function ahoraServidorMs() {
  const base = Date.now();
  const offset = await obtenerOffsetServidor();
  return Math.abs(offset) > UMBRAL_DESFASE_MS ? base + offset : base;
}
