/**
 * Combina los datos de formulario de un progreso de inscripción sin perder
 * identidad. Un valor vacío del formulario nuevo nunca debe borrar una
 * cédula, nombre, apellido o correo ya guardados; el resto de campos sí puede
 * vaciarse porque el usuario puede corregirlos (teléfono, condición, etc.).
 */
export const CAMPOS_IDENTIDAD_PROGRESO = Object.freeze(['cedula', 'nombre', 'apellido', 'correo']);

const esVacio = (valor) => valor == null || (typeof valor === 'string' && valor.trim() === '');

export function combinarDatosFormulario(existente, nuevo) {
  const base = { ...(existente || {}) };
  for (const [clave, valor] of Object.entries(nuevo || {})) {
    if (CAMPOS_IDENTIDAD_PROGRESO.includes(clave) && esVacio(valor) && !esVacio(base[clave])) {
      continue;
    }
    base[clave] = valor;
  }
  return base;
}
