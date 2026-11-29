// Lógica pura de tasas BCV (USD/EUR), compartida por el cliente y el script.
//
// No toca Firestore ni conoce el service account: valida payloads, decide si
// corresponde escribir, bloquea saltos anómalos y resuelve la fuente.
// El script `scripts/actualizar-tasas-bcv.mjs` reexporta estas funciones.

export const FUENTES_BCV = Object.freeze({
  USD: 'https://ve.dolarapi.com/v1/dolares/oficial',
  EUR: 'https://ve.dolarapi.com/v1/euros/oficial',
});

// Modo de tasa que el Operador controla desde Ajustes (configuraciones/privada):
// - `manual`: nadie actualiza las tasas; el admin las edita a mano.
// - `auto_bcv`: el cron/UI actualiza USD/EUR desde la fuente configurada.
export const MODOS_TASAS = Object.freeze({
  MANUAL: 'manual',
  AUTO_BCV: 'auto_bcv',
});

export const FUENTES_TASAS = Object.freeze({
  BCV_OFICIAL: 'bcv_oficial',
  DOLARAPI_BCV: 'dolarapi_bcv',
});

// Registro de fuentes automáticas.
// - `bcv_oficial`: el BCV no envía CORS y Cloudflare no puede validar su TLS
//   (526), así que SOLO el script Node lo lee directo (`server`). El navegador
//   no lo consulta: el modo BCV se actualiza por cron/script.
// - `dolarapi_bcv`: espejo con CORS; el navegador puede actualizar al instante,
//   pero puede atrasarse respecto de la página del BCV.
export const FUENTES_TASAS_INFO = Object.freeze({
  [FUENTES_TASAS.BCV_OFICIAL]: Object.freeze({
    nombre: 'BCV oficial',
    server: Object.freeze({ type: 'bcv_html', url: 'https://www.bcv.org.ve/' }),
  }),
  [FUENTES_TASAS.DOLARAPI_BCV]: Object.freeze({
    nombre: 'DolarAPI (BCV)',
    urls: FUENTES_BCV,
  }),
});

export const MAX_VARIACION_PCT_DEFAULT = 25;
export const DECIMALES_TASA = 4;

/** Modo de tasa válido; si falta o es inválido, se asume automático. */
export function normalizarModoTasas(valor) {
  const modo = String(valor || '').trim().toLowerCase();
  if (modo === MODOS_TASAS.MANUAL) return MODOS_TASAS.MANUAL;
  return MODOS_TASAS.AUTO_BCV;
}

/** Fuente válida; si falta o es inválida, se usa el BCV oficial. */
export function normalizarFuenteTasas(valor) {
  const fuente = String(valor || '').trim().toLowerCase();
  return FUENTES_TASAS_INFO[fuente] ? fuente : FUENTES_TASAS.BCV_OFICIAL;
}

/**
 * Resuelve modo y fuente desde `configuraciones/privada`.
 * `modoTasas` es la fuente de verdad; `autoTasas` queda como legado y se ignora.
 */
export function resolverModoTasas(privada = {}) {
  const modo = normalizarModoTasas(privada?.modoTasas);
  const fuente = normalizarFuenteTasas(privada?.fuenteTasas);
  return {
    modo,
    automatico: modo === MODOS_TASAS.AUTO_BCV,
    fuente,
  };
}

/** Devuelve la fuente resuelta con nombre, URLs de navegador y origen directo. */
export function resolverFuenteTasas(valor) {
  const clave = normalizarFuenteTasas(valor);
  const info = FUENTES_TASAS_INFO[clave];
  return {
    clave,
    nombre: info.nombre,
    urls: info.urls || null,
    server: info.server || null,
  };
}

/** Redondea una tasa a 4 decimales para evitar ruido de coma flotante. */
export function redondearTasa(valor) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return null;
  return Number(numero.toFixed(DECIMALES_TASA));
}

/**
 * Valida la respuesta de una fuente y devuelve la tasa normalizada.
 * Lanza si el payload no es un objeto, si `promedio` no es numérico/positivo o
 * si la moneda no coincide con la solicitada.
 */
export function normalizarTasa(raw, monedaEsperada) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Respuesta de tasa inválida: se esperaba un objeto.');
  }
  const esperada = String(monedaEsperada || '').trim().toUpperCase();
  const moneda = String(raw.moneda || '').trim().toUpperCase();
  if (esperada && moneda && moneda !== esperada) {
    throw new Error(`Tasa inesperada: se pidió ${esperada} y llegó ${moneda}.`);
  }
  const tasa = redondearTasa(raw.promedio);
  if (!(tasa > 0)) {
    throw new Error(`Tasa ${esperada || moneda || '(sin moneda)'} inválida: promedio=${raw.promedio}.`);
  }
  return {
    moneda: moneda || esperada,
    tasa,
    fechaActualizacion: raw.fechaActualizacion ? String(raw.fechaActualizacion) : null,
  };
}

/** Variación porcentual de `nueva` respecto de `actual`; null si no hay base válida. */
export function variacionPorcentual(actual, nueva) {
  const base = Number(actual);
  const valor = Number(nueva);
  if (!(base > 0) || !Number.isFinite(valor)) return null;
  return ((valor - base) / base) * 100;
}

/**
 * Decide si corresponde escribir y si el salto de tasa es seguro.
 *
 * - `aplicar` es true solo si alguna tasa cambió y no está bloqueada.
 * - `permitirVariacionAlta` (CLI `--force` o confirmación en UI) salta el guard.
 * - El guard se activa si USD o EUR se mueven más de `maxVariacionPct` (25% por
 *   defecto) respecto de la configuración vigente; así un dato erróneo de la
 *   fuente no reescribe todos los precios en Bs.
 */
export function decidirActualizacion({
  config = {},
  usd,
  eur,
  maxVariacionPct = MAX_VARIACION_PCT_DEFAULT,
  permitirVariacionAlta = false,
} = {}) {
  const tasaUSD = Number(usd?.tasa);
  const tasaEUR = Number(eur?.tasa);
  if (!(tasaUSD > 0) || !(tasaEUR > 0)) {
    throw new Error('Se requieren tasas USD y EUR válidas para decidir la actualización.');
  }

  const cambios = [];
  if (Number(config.tasaUSD) !== tasaUSD) cambios.push('tasaUSD');
  if (Number(config.tasaEUR) !== tasaEUR) cambios.push('tasaEUR');

  const variacionUSD = variacionPorcentual(config.tasaUSD, tasaUSD);
  const variacionEUR = variacionPorcentual(config.tasaEUR, tasaEUR);

  const fueraDeRango = [];
  const limite = Number(maxVariacionPct);
  if (Number.isFinite(limite) && limite > 0) {
    if (variacionUSD != null && Math.abs(variacionUSD) > limite) {
      fueraDeRango.push(`USD varía ${variacionUSD.toFixed(2)}% (> ${limite}%)`);
    }
    if (variacionEUR != null && Math.abs(variacionEUR) > limite) {
      fueraDeRango.push(`EUR varía ${variacionEUR.toFixed(2)}% (> ${limite}%)`);
    }
  }

  const bloqueado = fueraDeRango.length > 0 && !permitirVariacionAlta;

  return {
    tasaUSD,
    tasaEUR,
    variacionUSD,
    variacionEUR,
    cambios,
    fueraDeRango,
    bloqueado,
    aplicar: cambios.length > 0 && !bloqueado,
  };
}

/**
 * Consulta las dos URLs de la fuente y devuelve las tasas normalizadas.
 * Sirve tanto en el navegador (fetch global) como en Node 22+.
 */
export async function consultarTasasFuente(fuente, { fetchImpl, timeoutMs = 20000 } = {}) {
  const resuelta = typeof fuente === 'string' || fuente == null
    ? resolverFuenteTasas(fuente)
    : fuente;
  const urls = resuelta?.urls;
  if (!urls?.USD || !urls?.EUR) throw new Error('Fuente de tasas sin URLs USD/EUR.');

  const fetchFn = fetchImpl || (typeof fetch === 'function' ? fetch : null);
  if (!fetchFn) throw new Error('fetch no está disponible en este entorno.');

  const obtener = async (url) => {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const respuesta = await fetchFn(url, {
        signal: controller?.signal,
        headers: { accept: 'application/json' },
      });
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status} al consultar la API de tasas.`);
      return await respuesta.json();
    } catch (error) {
      if (error?.name === 'AbortError') throw new Error('La API de tasas no respondió a tiempo.');
      throw error;
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  const [rawUSD, rawEUR] = await Promise.all([obtener(urls.USD), obtener(urls.EUR)]);
  return {
    fuente: resuelta.clave,
    usd: normalizarTasa(rawUSD, 'USD'),
    eur: normalizarTasa(rawEUR, 'EUR'),
  };
}
