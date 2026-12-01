// ERR-115: acceso al panel del estudiante.
// Un usuario recién creado en el paso 1 queda autenticado por Firebase, pero
// NO debe ver el panel hasta tener una inscripción real (reserva, pack o
// acceso teórico). Mientras el pago esté pendiente o rechazado, el panel es
// limitado; solo con algo aprobado se habilita completo.

export const ESTADOS_PAGO_CON_ACCESO = ['Aprobado', 'Pendiente', 'Rechazado'];

// Entitlement = cualquier documento que represente un servicio del estudiante.
// Incluye reservas individuales, packs y accesos a teóricos.
export function evaluarAccesoPanel({ reservas = [], packs = [], accesos = [] } = {}) {
  const items = [...(reservas || []), ...(packs || []), ...(accesos || [])];
  const conAcceso = items.filter(
    (i) => ESTADOS_PAGO_CON_ACCESO.includes(i?.estadoPago) || i?.estadoCurso === 'Aprobado'
  );

  if (conAcceso.length === 0) {
    return { nivel: 'sin_acceso', motivo: 'sin_inscripcion' };
  }

  const aprobado = conAcceso.some(
    (i) => i?.estadoPago === 'Aprobado' || i?.estadoCurso === 'Aprobado'
  );
  if (aprobado) {
    return { nivel: 'aprobado', motivo: 'aprobado' };
  }

  const rechazado = conAcceso.some((i) => i?.estadoPago === 'Rechazado');
  return { nivel: 'pendiente', motivo: rechazado ? 'rechazado' : 'pendiente' };
}
