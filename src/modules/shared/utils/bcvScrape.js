// Parser puro del HTML del BCV (www.bcv.org.ve).
// Lo usa el script Node y los tests; no tiene dependencias.
//
// El BCV publica las tasas con formato venezolano: `1.016,30222575` (punto de
// miles, coma decimal) o `928,54540000`. También se tolera `928.5454`.

export function parseBcvNumber(raw) {
  let limpio = String(raw ?? '').replace(/[\s\u00a0]/g, '').trim();
  if (!limpio) return null;
  if (limpio.includes(',')) {
    // Punto = miles, coma = decimal.
    limpio = limpio.replace(/\./g, '').replace(',', '.');
  }
  const numero = Number(limpio);
  return Number.isFinite(numero) && numero > 0 ? numero : null;
}

/**
 * Extrae la tasa de un bloque `id="dolar"` / `id="euro"`.
 * El HTML tiene la forma:
 *   <div id="dolar" ...><strong class="strong-tb">928,54540000</strong></div>
 */
export function extraerTasaBcv(html, id) {
  const texto = String(html || '');
  const re = new RegExp(
    `id=["']${id}["'][\\s\\S]{0,2000}?<strong[^>]*>\\s*([\\d.,]+)\\s*</strong>`,
    'i'
  );
  const match = texto.match(re);
  return match ? parseBcvNumber(match[1]) : null;
}

/**
 * Devuelve `{ usd, eur, fechaActualizacion }` desde el HTML del BCV.
 * Lanza si falta alguna de las dos tasas o no son numéricas.
 */
export function parseBcvHtml(html) {
  const usd = extraerTasaBcv(html, 'dolar');
  const eur = extraerTasaBcv(html, 'euro');
  if (!(usd > 0) || !(eur > 0)) {
    throw new Error('No se pudieron extraer las tasas USD/EUR del BCV.');
  }
  const fecha = String(html || '').match(/content=["'](\d{4}-\d{2}-\d{2}T[^"']+)["']/);
  return {
    usd,
    eur,
    fechaActualizacion: fecha ? fecha[1] : null,
  };
}
