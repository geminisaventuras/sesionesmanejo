// ERR-116: resuelve los cursos de un pack contra el catálogo COMPLETO para
// distinguir activos, inactivos e inexistentes. Antes solo se miraban activos,
// se ocultaba el curso inactivo y el guardado fallaba con un mensaje genérico.

/**
 * @param {Array<string|number>} cursoIds ids guardados en el pack
 * @param {Array<object>} cursos catálogo completo (activos e inactivos)
 * @returns {{ seleccionadosDetalle: Array<{id: string, curso: object|null, activo: boolean}>, cursosInvalidos: Array, cursosSeleccionados: Array<object> }}
 */
export function resolverSeleccionPack(cursoIds = [], cursos = []) {
  const porId = new Map((cursos || []).map((c) => [String(c.id), c]));
  const seleccionadosDetalle = (cursoIds || []).map((id) => {
    const curso = porId.get(String(id)) || null;
    return { id: String(id), curso, activo: !!curso && curso.activo !== false };
  });
  const cursosInvalidos = seleccionadosDetalle.filter((d) => !d.curso || !d.activo);
  // El snapshot de precios solo usa activos: un curso inactivo no se vende.
  const cursosSeleccionados = seleccionadosDetalle.filter((d) => d.activo).map((d) => d.curso);
  return { seleccionadosDetalle, cursosInvalidos, cursosSeleccionados };
}

/**
 * Texto accionable que nombra los cursos que impiden guardar el pack.
 * @param {Array<{id: string, curso: object|null, activo: boolean}>} cursosInvalidos
 * @returns {string} p. ej. "inactivos: Prácticas Libre; no encontrados: 999"
 */
export function describirCursosInvalidos(cursosInvalidos = []) {
  const inactivos = cursosInvalidos.filter((d) => d.curso).map((d) => d.curso.nombre || d.id);
  const inexistentes = cursosInvalidos.filter((d) => !d.curso).map((d) => d.id);
  const detalles = [];
  if (inactivos.length) detalles.push(`inactivos: ${inactivos.join(', ')}`);
  if (inexistentes.length) detalles.push(`no encontrados: ${inexistentes.join(', ')}`);
  return detalles.join('; ');
}
