/**
 * Normaliza un texto corto: recorta espacios, deja el resto en minúscula y
 * pone en mayúscula la primera letra. Se usa en el perfil del Paso 1
 * (nombre, apellido y zona) para que la base de datos quede consistente.
 */
export function capitalizarPrimera(texto) {
  if (typeof texto !== 'string') return texto;
  const limpio = texto.trim();
  if (!limpio) return '';
  return limpio.charAt(0).toUpperCase() + limpio.slice(1).toLowerCase();
}

/**
 * Normaliza los campos de identidad que se persisten en Firestore.
 * No agrega campos ausentes y respeta cualquier otro dato del objeto.
 */
export function normalizarDatosPersonales(datos) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) return datos;
  const salida = { ...datos };
  for (const campo of ['nombre', 'apellido', 'zona']) {
    if (typeof salida[campo] === 'string') {
      salida[campo] = capitalizarPrimera(salida[campo]);
    }
  }
  return salida;
}

/**
 * Normaliza una cédula para comparar: deja solo dígitos y conserva ceros.
 * No se usa para almacenar, solo para validar coincidencias.
 */
export function normalizarCedula(valor) {
  return String(valor ?? '').replace(/\D/g, '');
}
