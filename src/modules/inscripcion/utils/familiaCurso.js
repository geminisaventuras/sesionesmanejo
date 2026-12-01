// Familia de una sesión para el paso 2 del registro.
// Una vez que el estudiante eligió una sesión en la página pública, el selector
// solo permite alternar dentro de su familia (equilibrio ↔ equilibrio avanzado).
// No se cruza de equilibrio a básica automática/sincrónica ni a práctica.

/**
 * El curso pertenece a la familia de equilibrio.
 * Acepta el tipo explícito y, mientras el catálogo legacy no tenga el tipo,
 * el nombre "Método de Equilibrio Avanzado y Control de Miedo".
 */
export function esFamiliaEquilibrio(curso) {
  if (!curso || typeof curso !== 'object') return false;
  const tipo = curso.tipoCurso;
  if (tipo === 'equilibrio' || tipo === 'equilibrio_avanzado') return true;
  return tipo === 'general' && /equilibrio/i.test(String(curso.nombre || ''));
}

/** Clave de familia usada para comparar opciones del selector. */
export function familiaCurso(curso) {
  return esFamiliaEquilibrio(curso) ? 'equilibrio' : 'otras';
}
