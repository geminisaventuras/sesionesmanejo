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
