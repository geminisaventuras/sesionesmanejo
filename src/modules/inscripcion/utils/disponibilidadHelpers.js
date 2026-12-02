// Disponibilidad pura del flujo de inscripcion.
// Extraida de InscripcionView sin cambiar la logica para reutilizarla en la
// proyeccion publica del asistente (fase 1b). No agregar reglas nuevas aqui.
import { afectaFechaAdmin, afectaHorarioAdmin, afectaInstructor, afectaProveedor, detectarBloqueosAgenda } from '../../shared/utils/bloqueosHelpers.js';
import { calcularNecesitaMoto, puedeCalcularDisponibilidad } from '../../shared/utils/motoHelpers.js';
import { ordenarHorarios } from '../../shared/utils/horarios.js';
import { filtrarMotosProveedorActivo } from './recursosHelpers.js';
import { getHoraIdOcupacion } from '../../shared/utils/reservaHelpers.js';
import { construirSlotsObjetivo, detectarSolapamiento, detectarLocksActivos } from './solapamientoHelpers.js';

const MAX_DIAS_RESERVA = 30;

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ Blindaje temporal absoluto (America/Caracas) Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
const getCaracasTime = () => {
  const d = new Date();
  const caracasStr = d.toLocaleString('en-US', { timeZone: 'America/Caracas' });
  return new Date(caracasStr);
};

const isPastBlock = (fecha, label, todayStr) => {
  if (fecha !== todayStr || !label) return false;
  try {
    const startStr = label.split('-')[0].trim();
    const parts = startStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!parts) return false;
    let hours = parseInt(parts[1], 10);
    const mins = parseInt(parts[2], 10);
    const modifier = parts[3].toUpperCase();
    if (modifier === 'PM' && hours < 12) hours += 12;
    if (modifier === 'AM' && hours === 12) hours = 0;
    const blockTime = getCaracasTime();
    blockTime.setHours(hours, mins, 0, 0);
    return getCaracasTime() > blockTime;
  } catch (e) { return false; }
};

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ FunciÃƒÂ³n pura de disponibilidad Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
export const evaluarDisponibilidad = ({
  form, horarios, instructores, motos, proveedoresPublicos, reservasConfirmadas, activeLocks, selectingBlockId, currentUserId, todayStr, lockId, bloqueosProveedor, cursoUnDia, cursoSeleccionado, sedeSeleccionada, bloqueosAdmin, bloqueosInstructor
}) => {
    // SSOT-MOTO-HELPERS: derivar necesidad de moto desde helper ÃƒÂºnico.
  const { cursoIncluyeMoto, necesitaMoto } = calcularNecesitaMoto(cursoSeleccionado, form.traeMoto);

  // PROVEEDOR-INACTIVO: las motos de un proveedor con `activo === false` no
  // se ofrecen. El filtro es puro y se aplica una sola vez por evaluaciÃƒÂ³n.
  // Fuente: espejo pÃƒÂºblico `proveedoresPublicos` (`{ id, activo }`).
  const motosPermitidas = filtrarMotosProveedorActivo(motos, proveedoresPublicos);

  // FIX-INSTRUCTORES-PERMITIDOS: SSOT para filtrar instructores permitidos por curso.
  // Si el curso no define instructoresPermitidos (o estÃƒÂ¡ vacÃƒÂ­o), todos los activos son vÃƒÂ¡lidos.
  const instructoresPermitidosCurso = cursoSeleccionado?.instructoresPermitidos;
  // FIX-ALT-B: fail-closed. Si el curso NO tiene instructoresPermitidos configurado,
  // NADIE puede impartirlo. Detecta config faltante antes de asignar instructor no calificado.
  const estaPermitido = (i) => {
    if (!Array.isArray(instructoresPermitidosCurso) || instructoresPermitidosCurso.length === 0) return false;
    return instructoresPermitidosCurso.includes(String(i.id));
  };
    const locksDeOtros = (activeLocks || []).filter(l => {
  if (l.userId === currentUserId) return false;
  // Validar estructura mÃƒÂ­nima del lock (evita locks corruptos)
  if (!l.instructorId || !l.fecha || !l.horaId || !l.expiresAt) {
    console.warn('[Disponibilidad] Descartando lock invÃƒÂ¡lido:', l);
    return false;
  }
  if (l.expiresAt.toMillis() <= Date.now()) return false;
  return true;
});
    // FIX-035: Sin filtro de userId. Las reservas propias tambiÃƒÂ©n ocupan.
  const reservasDeOtros = reservasConfirmadas || [];
   const isInstructorOcupado = (instructorId, bloqueId, fecha1, fecha2) => {
    const enReserva = reservasDeOtros.some(r => {
      if (r.estadoPago !== 'Pendiente' && r.estadoPago !== 'Aprobado') return false;
      if (r.instructorId !== instructorId) return false;
      // Helper unificado: resuelve el bloque efectivo segÃƒÂºn la fecha buscada.
      if (fecha1 && getHoraIdOcupacion(r, fecha1) === bloqueId) return true;
      if (fecha2 && getHoraIdOcupacion(r, fecha2) === bloqueId) return true;
      return false;
    });
    if (enReserva) return true;
    const enLock = locksDeOtros.some(lock => {
      if (lock.instructorId !== instructorId) return false;
      if (lock.horaId !== bloqueId) return false;
      return lock.fecha === fecha1 || (fecha2 && lock.fecha === fecha2);
    });
    return enLock;
  };
  const isMotoOcupada = (motoId, bloqueId, fecha1, fecha2) => {
    const enReserva = reservasDeOtros.some(r => {
      if (r.estadoPago !== 'Pendiente' && r.estadoPago !== 'Aprobado') return false;
      if (r.motoAsignadaId !== motoId && r.motoReposicionId !== motoId) return false;
      if (r.traeMoto === 'SÃƒÂ­') return false;
      if (fecha1 && getHoraIdOcupacion(r, fecha1) === bloqueId) return true;
      if (fecha2 && getHoraIdOcupacion(r, fecha2) === bloqueId) return true;
      return false;
    });
    if (enReserva) return true;
    const enLock = locksDeOtros.some(lock => {
      if (lock.motoAsignadaId !== motoId) return false;
      if (lock.horaId !== bloqueId) return false;
      return lock.fecha === fecha1 || (fecha2 && lock.fecha === fecha2);
    });
    return enLock;
  };

  const fecha2Calc = cursoUnDia
    ? null
    : (form.fecha1 ? (() => {
        const d = new Date(form.fecha1 + 'T12:00:00');
        d.setDate(d.getDate() + 1);
        return d.toISOString().split('T')[0];
      })() : null);
  const calcularBloque = (bloque, fecha1, fecha2) => {
      if (bloque.isLunch) return { ...bloque, disponible: false, reason: 'ALMUERZO', instructorId: null, motoAsignadaId: null };
    // SSOT-BLOQUEOS: validar bloqueosAdmin contra fecha1 Y fecha2 (cursos de 2 dÃƒÂ­as).
    const hayBloqueoAdmin = (bloqueosAdmin || []).some(b => {
      if (!afectaHorarioAdmin(b, bloque.id)) return false;
      if (afectaFechaAdmin(b, fecha1, form.sedeId)) return true;
      if (fecha2 && afectaFechaAdmin(b, fecha2, form.sedeId)) return true;
      return false;
    });
    if (hayBloqueoAdmin) {
      return { ...bloque, disponible: false, reason: 'BLOQUEO_ADMIN', instructorId: null, motoAsignadaId: null };
    }
      const horariosDeSede = sedeSeleccionada?.horariosHabilitados || [];
    const horariosDelCurso = cursoSeleccionado?.horariosPorSede?.[form.sedeId];
    const horariosPermitidos = (horariosDelCurso !== undefined) ? horariosDelCurso : horariosDeSede;
    if (horariosPermitidos.length > 0 && !horariosPermitidos.includes(bloque.id)) {
      return { ...bloque, disponible: false, reason: 'NO_OFRECIDO', instructorId: null, motoAsignadaId: null };
    }
    
    if (fecha1 < todayStr || isPastBlock(fecha1, bloque.label, todayStr))
      return { ...bloque, disponible: false, reason: 'CERRADO', instructorId: null, motoAsignadaId: null };
    if (bloque.id === selectingBlockId)
      return { ...bloque, disponible: true, reason: '', instructorId: null, motoAsignadaId: null, seleccionando: true };

    // El lock seleccionado NO se restaura a ciegas: debe pasar por las
    // mismas validaciones de admin/proveedor/instructor/moto. Si un bloqueo
    // posterior lo invalida, el efecto de InscripcionView libera el lock.
    const instructoresDisponibles = (instructores || [])
      .filter(i => i.activo && (i.sedes || []).includes(form.sedeId))
      .filter(i => estaPermitido(i))
      .filter(i => !isInstructorOcupado(i.id, bloque.id, fecha1, fecha2))
      .filter(i => !(bloqueosInstructor || []).some(b =>
        afectaInstructor(b, i.id, fecha1, bloque.id, form.sedeId) ||
        (fecha2 && afectaInstructor(b, i.id, fecha2, bloque.id, form.sedeId))
      ));


        let motosDisponibles = [];
    if (necesitaMoto) {
      motosDisponibles = (motosPermitidas || [])
        .filter(m => m.activo && m.tipo === form.tipoMoto && (m.sedes || []).includes(form.sedeId))
        .filter(m => !isMotoOcupada(m.id, bloque.id, fecha1, fecha2));
    }
    const motosDisponiblesBase = motosDisponibles;
      // Filtrar motos bloqueadas por el proveedor (solo si el estudiante necesita moto)
    if (necesitaMoto && motosDisponibles.length > 0) {
      // SSOT-BLOQUEOS: bloqueo de proveedor contra fecha1 Y fecha2 (cursos de 2 dÃƒÂ­as).
      motosDisponibles = motosDisponibles.filter(m => {
        const bloqueado = (bloqueosProveedor || []).some(b =>
          afectaProveedor(b, m.id, fecha1, bloque.label, m.proveedorId) ||
          (fecha2 && afectaProveedor(b, m.id, fecha2, bloque.label, m.proveedorId))
        );
        return !bloqueado;
      });
    }
    // Si originalmente habÃƒÂ­a motos disponibles y el bloqueo del proveedor las eliminÃƒÂ³,
    // reciÃƒÂ©n aquÃƒÂ­ reportamos BLOQUEO_PROVEEDOR.
    if (necesitaMoto && motosDisponibles.length === 0 && instructoresDisponibles.length > 0 && motosDisponiblesBase.length > 0) {
      return { ...bloque, disponible: false, reason: 'BLOQUEO_PROVEEDOR', instructorId: null, motoAsignadaId: null };
    }

   const instructorSeleccionado = instructoresDisponibles.find(i => i.esPrincipal) || instructoresDisponibles[0];

if (!necesitaMoto) {
  if (instructorSeleccionado)
    return { ...bloque, disponible: true, reason: '', instructorId: instructorSeleccionado.id, motoAsignadaId: null };
} else {
  if (instructorSeleccionado && motosDisponibles.length > 0)
    return { ...bloque, disponible: true, reason: '', instructorId: instructorSeleccionado.id, motoAsignadaId: motosDisponibles[0].id };
}

    // FIX-NO-DISPONIBLE: contar instructores permitidos ANTES del filtro de bloqueo.
    // Si todos los permitidos estÃƒÂ¡n bloqueados por bloqueosInstructor Ã¢â€ â€™ NO_DISPONIBLE.
    // Si hay algÃƒÂºn permitido libre pero ocupado por reserva Ã¢â€ â€™ RESERVADO (comportamiento actual).
    const instructoresPermitidosTotal = (instructores || [])
      .filter(i => i.activo && (i.sedes || []).includes(form.sedeId))
      .filter(i => estaPermitido(i))
      .length;
    const instructoresTotal = (instructores || []).filter(i => i.activo && (i.sedes || []).includes(form.sedeId))
      .filter(i => estaPermitido(i))
      .filter(i => !(bloqueosInstructor || []).some(b =>
        afectaInstructor(b, i.id, fecha1, bloque.id, form.sedeId) ||
        (fecha2 && afectaInstructor(b, i.id, fecha2, bloque.id, form.sedeId))
      ));
           const motosTotal = (motosPermitidas || []).filter(m => m.activo && m.tipo === form.tipoMoto && (m.sedes || []).includes(form.sedeId));
    // PROVEEDOR-INACTIVO: si habÃƒÂ­a motos elegibles y todas quedaron fuera por
    // proveedor inactivo, el bloque se reporta con el estado "No disponible".
    const motosElegiblesBase = (motos || []).filter(m => m.activo && m.tipo === form.tipoMoto && (m.sedes || []).includes(form.sedeId));
    const sinMotoPorProveedorInactivo = necesitaMoto && motosTotal.length === 0 && motosElegiblesBase.length > 0;
        const instructoresLibresSinLocks = instructoresTotal.filter(i => !reservasDeOtros.some(r => {
      if (r.instructorId !== i.id) return false;
      if (fecha1 && getHoraIdOcupacion(r, fecha1) === bloque.id) return true;
      if (fecha2 && getHoraIdOcupacion(r, fecha2) === bloque.id) return true;
      return false;
    })).length;

    const motosLibresSinLocks = necesitaMoto
      ? motosTotal.filter(m => !reservasDeOtros.some(r => {
          if (r.traeMoto === 'SÃƒÂ­') return false;
          if (r.motoAsignadaId !== m.id && r.motoReposicionId !== m.id) return false;
          if (fecha1 && getHoraIdOcupacion(r, fecha1) === bloque.id) return true;
          if (fecha2 && getHoraIdOcupacion(r, fecha2) === bloque.id) return true;
          return false;
        })).length
      : 999;
    // ERR-072: sin motos del tipo elegido en la sede no es "Reservado": no hay
    // flota de ese tipo. El paso 3 lo comunica como SIN_MOTO.
    const sinMotoDelTipo = necesitaMoto && motosTotal.length === 0 && motosElegiblesBase.length === 0;
    // FIX-NO-DISPONIBLE: discriminar entre "todos los permitidos bloqueados" (NO_DISPONIBLE)
    // y "instructores ocupados por reserva" (RESERVADO, comportamiento actual).
    const reasonInactividad = sinMotoDelTipo
      ? 'SIN_MOTO'
      : ((instructoresPermitidosTotal > 0 && instructoresTotal.length === 0) || sinMotoPorProveedorInactivo)
        ? 'NO_DISPONIBLE'
        : 'RESERVADO';
    if (!necesitaMoto) {
      
      if (instructoresLibresSinLocks === 0) return { ...bloque, disponible: false, reason: reasonInactividad, instructorId: null, motoAsignadaId: null };
    
      return { ...bloque, disponible: false, reason: 'EN_ESPERA_PAGO', instructorId: null, motoAsignadaId: null };
    } else {
      if (instructoresLibresSinLocks === 0 || motosLibresSinLocks === 0) return { ...bloque, disponible: false, reason: reasonInactividad, instructorId: null, motoAsignadaId: null };
      return { ...bloque, disponible: false, reason: 'EN_ESPERA_PAGO', instructorId: null, motoAsignadaId: null };
    }
  };

  const today = todayStr;
  
  const maxDate = (() => {
    const d = new Date(todayStr + 'T12:00:00');
    d.setDate(d.getDate() + MAX_DIAS_RESERVA - 1);
    return d.toISOString().split('T')[0];
  })();

  const diasDisponibles = [];
  // SSOT-MOTO-HELPERS: calcular dÃƒÂ­as cuando sede + (tipoMoto O curso sin moto).
  if (puedeCalcularDisponibilidad(form.sedeId, form.tipoMoto, cursoSeleccionado)) {
    const cursor = new Date(today + 'T12:00:00');
    const fin = new Date(maxDate + 'T12:00:00');
    while (cursor <= fin) {
      const fechaStr = cursor.toISOString().split('T')[0];
            const fecha2Candidate = cursoUnDia
        ? null
        : (() => {
            const d2 = new Date(cursor);
            d2.setDate(d2.getDate() + 1);
            return d2.toISOString().split('T')[0];
          })();
      const hayAlguno = (horarios || []).filter(h => h.activo && !h.isLunch).some(bloque => {
        const info = calcularBloque(bloque, fechaStr, fecha2Candidate);
        return info.disponible;
      });
      diasDisponibles.push({ fecha: fechaStr, disponible: hayAlguno });
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  const bloques = ordenarHorarios((horarios || []).filter(h => h.activo)).map(b => calcularBloque(b, form.fecha1, fecha2Calc));

  return { diasDisponibles, bloques, fecha2Calc, maxDate };
};

/**
 * ERR-118: revalidación final del recurso elegido antes de crear la reserva.
 *
 * La grilla del paso 3 ya usa el bloque efectivo de D2 (`horaIdReposicion`),
 * pero un formulario restaurado puede llegar al paso 4 con `instructorId` /
 * `motoAsignadaId` guardados de una selección anterior. Este guard replica el
 * cross-check del servidor (reservas, locks y bloqueos) para D1 y D2 y evita
 * que el usuario pague un bloque que el servidor va a rechazar.
 *
 * Es puro: no consulta Firestore ni modifica estado.
 */
export function validarSeleccionHorario({
  form = {},
  cursoSeleccionado = null,
  horarios = [],
  instructores = [],
  motos = [],
  proveedoresPublicos = [],
  reservasConfirmadas = [],
  activeLocks = [],
  currentUserId = null,
  bloqueosAdmin = [],
  bloqueosProveedor = [],
  bloqueosInstructor = [],
  fecha2Calc = null,
  todayStr = null
} = {}) {
  const fecha1 = form.fecha1 || null;
  const horaId = form.horaId || null;
  const fecha2 = fecha2Calc || null;

  if (!fecha1 || !horaId) return { ok: false, motivo: 'horario-invalido' };
  if (todayStr && fecha1 < todayStr) return { ok: false, motivo: 'fecha-pasada', fecha: fecha1 };

  const horario = (horarios || []).find(h => String(h.id) === String(horaId));
  if (!horario || horario.activo === false || horario.isLunch) {
    return { ok: false, motivo: 'horario-invalido', fecha: fecha1 };
  }

  const instructorId = form.instructorId || null;
  const instructor = (instructores || []).find(i => String(i.id) === String(instructorId));
  const permitidos = cursoSeleccionado?.instructoresPermitidos;
  const instructorPermitido = Array.isArray(permitidos)
    && permitidos.length > 0
    && permitidos.includes(String(instructorId));
  if (!instructor || !instructor.activo || !(instructor.sedes || []).includes(form.sedeId) || !instructorPermitido) {
    return { ok: false, motivo: 'instructor-invalido', fecha: fecha1 };
  }

  const { necesitaMoto } = calcularNecesitaMoto(cursoSeleccionado, form.traeMoto);
  let moto = null;
  if (necesitaMoto) {
    moto = (motos || []).find(m => String(m.id) === String(form.motoAsignadaId));
    const motoPermitida = moto
      && moto.activo
      && moto.tipo === form.tipoMoto
      && (moto.sedes || []).includes(form.sedeId)
      && filtrarMotosProveedorActivo([moto], proveedoresPublicos).length > 0;
    if (!motoPermitida) return { ok: false, motivo: 'moto-invalida', fecha: fecha1 };
  }

  const slots = construirSlotsObjetivo({ fecha: fecha1, fecha2, horaId, horaId2: horaId });
  const fechas = slots.map(s => s.fecha);

  const bloqueoAdmin = (bloqueosAdmin || []).find(b =>
    afectaHorarioAdmin(b, horaId)
    && fechas.some(f => afectaFechaAdmin(b, f, form.sedeId))
  );
  if (bloqueoAdmin) {
    return { ok: false, motivo: 'bloqueo-admin', fecha: fechas.find(f => afectaFechaAdmin(bloqueoAdmin, f, form.sedeId)) };
  }

  const slotsConLabel = slots.map(slot => ({ ...slot, horaLabel: horario.label || null }));
  const bloqueosAgenda = detectarBloqueosAgenda({
    slots: slotsConLabel,
    instructorId,
    motoId: moto?.id || null,
    motoProveedorId: moto?.proveedorId || null,
    sedeId: form.sedeId,
    bloquesGlobales: bloqueosProveedor,
    bloquesInstructores: bloqueosInstructor
  });
  if (bloqueosAgenda.length > 0) {
    const conflicto = bloqueosAgenda[0];
    return {
      ok: false,
      motivo: conflicto.tipo === 'proveedor' ? 'bloqueo-proveedor' : 'bloqueo-instructor',
      fecha: conflicto.fecha || fecha1
    };
  }

  const solapamiento = detectarSolapamiento({
    reservasConfirmadas,
    slotsObjetivo: slots,
    instructorId,
    motoAsignadaId: moto?.id || null
  });
  if (solapamiento.haySolapamiento) {
    const conflicto = solapamiento.conflictos[0];
    return {
      ok: false,
      motivo: conflicto.tipo.includes('instructor') ? 'ocupado-instructor' : 'ocupado-moto',
      fecha: conflicto.fecha,
      reservaId: conflicto.reservaId || null
    };
  }

  const lockConflicto = detectarLocksActivos({
    locksTemporales: activeLocks,
    slotsObjetivo: slots,
    instructorId,
    motoAsignadaId: moto?.id || null,
    currentUserId
  });
  if (lockConflicto.hayConflicto) {
    const conflicto = lockConflicto.conflictos[0];
    return { ok: false, motivo: 'lock', fecha: conflicto.fecha };
  }

  return { ok: true, slots };
}
