// @build: 2026-11-19 | id: FINANCE-UTILS | desc: Cálculos, filtros y compatibilidad del módulo financiero
import {
  comisionInstructorReserva,
  comisionInstructorTotal,
  comisionProveedorReserva,
  asignacionesPendientesInstructor,
  construirAsignacionesInstructor,
  construirAsignacionesProveedor,
  esPendienteInstructor
} from '../../shared/utils/finanzasHelpers.js';
import { getEstadoLogico } from '../../shared/utils/estadoHelpers.js';
import { formatearMonto } from '../../shared/utils/currency.js';
import {
  obtenerFechaVenezuela,
  inicioMesVenezuela,
  inicioSemanaVenezuela
} from '../../shared/utils/zonahoraria.js';
import { CATEGORIAS, FINANZAS_DEFAULT, etiquetaCategoria, tipoCategoria } from './financeConstants.js';
import { calcularIngresosMes } from '../utils/resumenAdmin.js';

// Disponibilidad financiera: dinero cobrado menos lo comprometido. Es puro y
// no escribe Firestore. El bloqueo se decide por estado lógico, no por fecha.
const ESTADOS_BLOQUEADOS = new Set(['asignada', 'en_curso', 'ausente', 'tiempo_pendiente']);
const CATEGORIAS_GASTO = new Set(['gasto_operativo', 'pago_extra_personal', 'ajuste', 'devolucion']);
const DIAS_COMISION_VENCIDA = 7;

const numero = (valor, fallback = 0) => {
  const n = Number(valor);
  return Number.isFinite(n) ? n : fallback;
};

const redondear2 = (valor) => Math.round((numero(valor) + Number.EPSILON) * 100) / 100;

const RE_FECHA_DIA = /^(\d{4}-\d{2}-\d{2})/;

const fechaClave = (valor) => {
  if (!valor) return null;
  if (typeof valor === 'string') {
    const coincidencia = RE_FECHA_DIA.exec(valor);
    return coincidencia ? coincidencia[1] : null;
  }
  if (typeof valor?.toDate === 'function') return obtenerFechaVenezuela(valor.toDate());
  if (valor instanceof Date) return obtenerFechaVenezuela(valor);
  return null;
};

const hoyClaveDe = (hoy) => {
  if (!hoy) return obtenerFechaVenezuela();
  if (typeof hoy === 'string') {
    const coincidencia = RE_FECHA_DIA.exec(hoy);
    if (coincidencia) return coincidencia[1];
  }
  return obtenerFechaVenezuela(hoy);
};

/**
 * ¿La fecha (string, Date o Timestamp) cae en el mes calendario VET actual?
 * Se usa para acotar ingresos y extras al mes visible en Inicio/Finanzas.
 */
export const esFechaDelMesActual = (valor, ahora = new Date()) => {
  const fecha = fechaClave(valor);
  if (!fecha) return false;
  return fecha.slice(0, 7) === obtenerFechaVenezuela(ahora).slice(0, 7);
};

const diasCalendario = (desde, hasta) => {
  if (!desde || !hasta) return null;
  const [anioA, mesA, diaA] = desde.split('-').map(Number);
  const [anioB, mesB, diaB] = hasta.split('-').map(Number);
  if ([anioA, mesA, diaA, anioB, mesB, diaB].some((valor) => !Number.isFinite(valor))) return null;
  const inicio = Date.UTC(anioA, mesA - 1, diaA, 12);
  const fin = Date.UTC(anioB, mesB - 1, diaB, 12);
  return Math.round((fin - inicio) / 86400000);
};

const fechaMayor = (a, b) => {
  if (!a) return b || null;
  if (!b) return a;
  return a >= b ? a : b;
};

const tieneId = (valor) => valor != null && valor !== '';

const normalizarRango = (valor) => (valor == null || valor === '' ? null : fechaClave(valor));

const dosDigitos = (valor) => String(valor).padStart(2, '0');

/**
 * Rangos de período para el selector de Disponibilidad. Devuelve límites
 * `YYYY-MM-DD` en calendario VET; `null` en `desde`/`hasta` significa "todo".
 */
export const rangoPeriodo = (clave, {
  desde = null,
  hasta = null,
  hoy = obtenerFechaVenezuela()
} = {}) => {
  const hoyClave = hoyClaveDe(hoy);
  const [anio, mes] = hoyClave.split('-').map(Number);

  if (clave === 'mes_anterior') {
    const anioAnterior = mes === 1 ? anio - 1 : anio;
    const mesAnterior = mes === 1 ? 12 : mes - 1;
    const ultimoDia = new Date(Date.UTC(anio, mes - 1, 0, 12)).getUTCDate();
    return {
      desde: `${anioAnterior}-${dosDigitos(mesAnterior)}-01`,
      hasta: `${anioAnterior}-${dosDigitos(mesAnterior)}-${dosDigitos(ultimoDia)}`,
      label: 'Mes anterior'
    };
  }

  if (clave === 'anio') {
    return { desde: `${anio}-01-01`, hasta: hoyClave, label: 'Este año' };
  }

  if (clave === 'todo') {
    return { desde: null, hasta: null, label: 'Todo' };
  }

  if (clave === 'personalizado') {
    return {
      desde: normalizarRango(desde),
      hasta: normalizarRango(hasta),
      label: 'Personalizado'
    };
  }

  return { desde: inicioMesVenezuela(hoyClave), hasta: hoyClave, label: 'Este mes' };
};

/**
 * Corte operativo de Finanzas (T-200 / FT-104). Default: activo desde
 * 2026-12-01 con saldo inicial 0. El saldo se suma una sola vez en la vista;
 * no se incluye en cajaCobrada. Puro: no lee ni escribe Firestore.
 */
export const getCorteFinanzas = (config = {}) => {
  const corte = config?.finanzas?.corte;
  const corteValido = corte && typeof corte === 'object' ? corte : null;
  const moneda = corteValido?.moneda || config?.monedaPagoStaff || 'USD';

  if (!corteValido) {
    return { activo: true, fecha: '2026-12-01', saldoInicial: 0, moneda };
  }

  if (corteValido.activo === false) {
    return { activo: false, fecha: null, saldoInicial: 0, moneda };
  }

  const saldo = Number(corteValido.saldoInicial);
  return {
    activo: true,
    fecha: fechaClave(corteValido.fecha) || '2026-12-01',
    saldoInicial: Number.isFinite(saldo) ? redondear2(saldo) : 0,
    moneda
  };
};

/**
 * Filtra el operativo desde el corte. No muta: devuelve un array nuevo.
 * - campo: 'fechaSesion' usa max(fecha, fecha2); sin fecha válida se excluye.
 * - campo: 'fecha' usa item.fecha.
 * Sin corte activo devuelve exactamente el mismo array recibido.
 */
export const aplicarCorte = (items, corte, { campo = 'fecha' } = {}) => {
  if (!corte?.activo || !corte?.fecha) return items;
  if (!Array.isArray(items)) return [];

  const corteFecha = fechaClave(corte.fecha);
  if (!corteFecha) return items;

  return items.filter((item) => {
    const fecha = campo === 'fechaSesion'
      ? fechaMayor(fechaClave(item?.fecha), fechaClave(item?.fecha2))
      : campo === 'fechaCompra'
        ? (fechaClave(item?.fechaCompra) || fechaClave(item?.createdAt))
        : fechaClave(item?.fecha);
    if (!fecha) return false;
    return fecha >= corteFecha;
  });
};

const saldoAsignacion = (asignacion) => Math.max(
  0,
  numero(asignacion?.monto) - numero(asignacion?.montoPagado)
);

const comisionPendienteDeReserva = (reserva, config = {}) => {
  const instructor = construirAsignacionesInstructor(reserva).some(
    (asignacion) => tieneId(asignacion.instructorId) && saldoAsignacion(asignacion) > 0
  );
  if (instructor) return true;
  return construirAsignacionesProveedor(reserva, config).some(
    (asignacion) => asignacion.pagado !== true &&
      tieneId(asignacion.proveedorId) &&
      numero(asignacion.monto) > 0
  );
};

// Alias históricos del módulo financiero: delegan en los helpers compartidos de America/Caracas.
export const hoyVET = (fecha = new Date()) => obtenerFechaVenezuela(fecha);
export const inicioMesVET = (fecha = new Date()) => inicioMesVenezuela(fecha);
export const inicioSemanaVET = (fecha = new Date()) => inicioSemanaVenezuela(fecha);

export const fechaVisible = (fecha) => (fecha ? String(fecha).slice(0, 10) : '—');

export const getFinanzasConfig = (config = {}) => {
  const finanzas = config?.finanzas || {};
  return {
    ...FINANZAS_DEFAULT,
    ...finanzas,
    iva: { ...FINANZAS_DEFAULT.iva, ...(finanzas.iva || {}) }
  };
};

export const inferirCategoriaMovimiento = (mov = {}) => {
  if (mov.categoria && CATEGORIAS[mov.categoria]) return mov.categoria;
  const desc = String(mov.desc || '').toLowerCase();
  if (desc.includes('inscripci') || desc.includes('reserva') || desc.includes('pack') || desc.includes('acceso')) {
    return 'ingreso_reserva';
  }
  if (desc.includes('comisi')) return mov.tipo === 'ingreso' ? 'ingreso_reserva' : 'comision_instructor';
  if (desc.includes('impuesto') || desc.includes('iva') || desc.includes('igtf')) return 'impuesto';
  if (desc.includes('gasto')) return 'gasto_operativo';
  return mov.tipo === 'ingreso' ? 'ingreso_extra' : 'gasto_operativo';
};

/**
 * Conciliación de ingresos del mes (T-202 / ERR-128).
 * - `ingresosAprobados`: reservas y packs Aprobados por fecha de compra VET,
 *   sin hijas de pack (la misma base del Inicio).
 * - `cajaReservas`: movimientos `ingreso_reserva` del mes.
 * - `extras`: otros ingresos del mes (no reserva); ya son caja.
 * - `diferencia`: aprobado sin movimiento de caja (o con otra fecha/monto).
 * Puro: no lee ni escribe Firestore.
 */
export const calcularConciliacionIngresos = ({
  reservas = [],
  packs = [],
  movimientos = [],
  ahora = new Date()
} = {}) => {
  const ingresosAprobados = calcularIngresosMes({ reservas, packs, ahora });
  const ingresosMes = (movimientos || []).filter(
    (mov) => mov?.tipo === 'ingreso' && esFechaDelMesActual(mov?.fecha ?? mov?.createdAt, ahora)
  );
  const cajaReservas = ingresosMes
    .filter((mov) => inferirCategoriaMovimiento(mov) === 'ingreso_reserva')
    .reduce((acc, mov) => acc + numero(mov?.monto), 0);
  const extras = ingresosMes
    .filter((mov) => inferirCategoriaMovimiento(mov) !== 'ingreso_reserva')
    .reduce((acc, mov) => acc + numero(mov?.monto), 0);
  const cajaTotal = redondear2(cajaReservas + extras);

  return {
    ingresosAprobados: redondear2(ingresosAprobados),
    cajaReservas: redondear2(cajaReservas),
    extras: redondear2(extras),
    cajaTotal,
    ingresosEconomicos: redondear2(ingresosAprobados + extras),
    diferencia: redondear2(ingresosAprobados - cajaReservas)
  };
};

export const normalizarMovimiento = (mov = {}) => {
  const categoria = inferirCategoriaMovimiento(mov);
  return {
    ...mov,
    categoria,
    categoriaLabel: etiquetaCategoria(categoria),
    tipo: mov.tipo || tipoCategoria(categoria),
    monto: Number(mov.monto) || 0,
    moneda: mov.moneda || 'USD',
    fecha: fechaVisible(mov.fecha),
    estado: mov.estado || 'confirmado',
    origen: mov.origen || (categoria === 'ingreso_reserva' ? 'reserva' : 'manual'),
    descripcionVisible: mov.desc || etiquetaCategoria(categoria)
  };
};

export const calcularDeudas = ({ reservas = [], instructores = [], proveedores = [], config = {} }) => {
  const deudasInst = instructores.map((instructor) => {
    const pendientes = reservas.filter((r) => esPendienteInstructor(r, instructor.id));
    return {
      ...instructor,
      tipo: 'instructor',
      deuda: pendientes.reduce((acc, r) => acc + comisionInstructorReserva(r, instructor.id), 0),
      reservaIds: pendientes.map((r) => r.id)
    };
  }).filter((i) => i.deuda > 0);

  // D2-FINANZAS: la deuda de proveedor se calcula por asignaciones pendientes,
  // no por comisión completa. Incluye al proveedor de reposición de D2.
  const reservasAprobadas = reservas.filter((r) => r.estadoPago === 'Aprobado');
  const deudasProv = proveedores.map((proveedor) => {
    const asignaciones = [];
    reservasAprobadas.forEach((reserva) => {
      construirAsignacionesProveedor(reserva, config).forEach((asignacion) => {
        if (asignacion.pagado === true) return;
        if (asignacion.proveedorId == null || asignacion.proveedorId === '') return;
        if (String(asignacion.proveedorId) !== String(proveedor.id)) return;
        asignaciones.push({
          reservaId: reserva.id,
          dia: asignacion.dia,
          monto: asignacion.monto
        });
      });
    });

    const deuda = Math.round(
      asignaciones.reduce((acc, asignacion) => acc + (Number(asignacion.monto) || 0), 0) * 100
    ) / 100;

    return {
      ...proveedor,
      tipo: 'proveedor',
      deuda,
      reservaIds: [...new Set(asignaciones.map((asignacion) => asignacion.reservaId))],
      asignaciones
    };
  }).filter((p) => p.deuda > 0);

  return {
    deudasInst,
    deudasProv,
    total: [...deudasInst, ...deudasProv].reduce((acc, item) => acc + item.deuda, 0)
  };
};

export const calcularResumen = ({ reservas = [], movimientos = [], config = {} }) => {
  const aprobadas = reservas.filter((r) => r.estadoPago === 'Aprobado');
  const ingresosDevengados = aprobadas.reduce((acc, r) => acc + (Number(r.pagoTotalMoneda) || 0), 0);
  const comisionesDevengadas = aprobadas.reduce(
    (acc, r) => acc + comisionInstructorTotal(r) + comisionProveedorReserva(r, config),
    0
  );

  const normalizados = (movimientos || []).map(normalizarMovimiento);
  const delMes = normalizados.filter((m) => m.fecha >= inicioMesVET());
  const ingresosCaja = delMes.filter((m) => m.tipo === 'ingreso').reduce((acc, m) => acc + m.monto, 0);
  const egresosCaja = delMes.filter((m) => m.tipo === 'egreso').reduce((acc, m) => acc + m.monto, 0);
  const utilidadCaja = ingresosCaja - egresosCaja;
  const deudas = calcularDeudas({ reservas, instructores: [], proveedores: [], config });

  return {
    ingresosDevengados,
    comisionesDevengadas,
    utilidadDevengada: ingresosDevengados - comisionesDevengadas,
    ingresosCaja,
    egresosCaja,
    utilidadCaja,
    margen: ingresosCaja > 0 ? (utilidadCaja / ingresosCaja) * 100 : 0,
    deudasPersonal: deudas.total,
    movimientosMes: delMes
  };
};

/**
 * Disponibilidad financiera de solo lectura (T-198 / FT-102).
 * - cajaCobrada: histórico de movimientos (ingreso - egreso).
 * - bloqueadoSesiones: monto de reservas aprobadas aún no completadas.
 * - porPagarActores: comisiones pendientes de reservas ya completadas.
 * - libre: cajaCobrada - bloqueadoSesiones - porPagarActores.
 * Las comisiones de sesiones futuras NO se suman aparte: ya viven en el bloqueo.
 * Pura: no lee ni escribe Firestore.
 */
export const calcularDisponibilidad = (opciones = {}) => {
  const opcionesSeguras = opciones || {};
  const {
    reservas = [],
    instructores = [],
    proveedores = [],
    movimientos = [],
    config = {},
    hoy = obtenerFechaVenezuela(),
    desde = null,
    hasta = null
  } = opcionesSeguras;
  const hoyClave = hoyClaveDe(hoy);
  const tieneDesde = Object.prototype.hasOwnProperty.call(opcionesSeguras, 'desde');
  const tieneHasta = Object.prototype.hasOwnProperty.call(opcionesSeguras, 'hasta');
  const rango = {
    desde: tieneDesde ? normalizarRango(desde) : inicioMesVenezuela(hoyClave),
    hasta: tieneHasta ? normalizarRango(hasta) : hoyClave
  };
  const moneda = config.monedaPagoStaff || 'USD';

  const analisis = (reservas || []).map((reserva) => {
    const estadoLogico = getEstadoLogico(reserva);
    const bloqueada = reserva?.estadoPago === 'Aprobado' && ESTADOS_BLOQUEADOS.has(estadoLogico);
    const monto = redondear2(numero(reserva?.pagoTotalMoneda) || numero(reserva?.precio));
    const comisionInstructor = redondear2(comisionInstructorTotal(reserva));
    const comisionProveedor = redondear2(comisionProveedorReserva(reserva, config));
    const fecha = fechaClave(reserva?.fecha);
    const fecha2 = fechaClave(reserva?.fecha2);
    const referencia = fechaMayor(fecha, fecha2);
    const diasParaLiberar = referencia == null ? null : Math.max(0, diasCalendario(hoyClave, referencia));

    return {
      reserva,
      sesion: {
        reservaId: reserva?.id ?? null,
        estudiante: `${reserva?.nombre || ''} ${reserva?.apellido || ''}`.trim(),
        cursoId: reserva?.cursoId ?? null,
        fecha,
        fecha2,
        estadoPago: reserva?.estadoPago ?? null,
        estadoCurso: reserva?.estadoCurso ?? null,
        estadoLogico,
        monto,
        comisionInstructor,
        comisionProveedor,
        margen: redondear2(monto - comisionInstructor - comisionProveedor),
        tutorId: reserva?.instructorId ?? null,
        proveedorId: reserva?.proveedorId ?? null,
        diasParaLiberar,
        bloqueada,
        motivo: bloqueada ? estadoLogico : null
      }
    };
  });

  const sesiones = analisis.map((item) => item.sesion);

  const bloqueadoSesiones = redondear2(
    analisis.reduce((acc, item) => acc + (item.sesion.bloqueada ? item.sesion.monto : 0), 0)
  );

  const cajaCobrada = redondear2(
    (movimientos || []).reduce((acc, movimiento) => {
      const monto = numero(movimiento?.monto);
      if (movimiento?.tipo === 'ingreso') return acc + monto;
      if (movimiento?.tipo === 'egreso') return acc - monto;
      return acc;
    }, 0)
  );

  const normalizados = (movimientos || []).map(normalizarMovimiento);
  const delPeriodo = normalizados.filter((movimiento) => (
    (!rango.desde || movimiento.fecha >= rango.desde) &&
    (!rango.hasta || movimiento.fecha <= rango.hasta)
  ));
  const movimientosPeriodo = [...delPeriodo].sort(
    (a, b) => String(b.fecha).localeCompare(String(a.fecha))
  );
  const sumarMovimientos = (filtro) => redondear2(
    movimientosPeriodo
      .filter(filtro)
      .reduce((acc, movimiento) => acc + numero(movimiento.monto), 0)
  );
  const ingresosPeriodo = sumarMovimientos((movimiento) => movimiento.tipo === 'ingreso');
  const egresosPeriodo = sumarMovimientos((movimiento) => movimiento.tipo === 'egreso');
  const periodo = {
    desde: rango.desde,
    hasta: rango.hasta,
    ingresos: ingresosPeriodo,
    egresos: egresosPeriodo,
    pagosInstructores: sumarMovimientos(
      (movimiento) => movimiento.tipo === 'egreso' && movimiento.categoria === 'comision_instructor'
    ),
    pagosProveedores: sumarMovimientos(
      (movimiento) => movimiento.tipo === 'egreso' && movimiento.categoria === 'comision_proveedor'
    ),
    gastos: sumarMovimientos(
      (movimiento) => movimiento.tipo === 'egreso' && CATEGORIAS_GASTO.has(movimiento.categoria)
    ),
    resultado: redondear2(ingresosPeriodo - egresosPeriodo),
    movimientos: movimientosPeriodo
  };

  const comisiones = [];

  (instructores || []).forEach((instructor) => {
    if (!tieneId(instructor?.id)) return;
    let monto = 0;
    const reservaIds = new Set();
    analisis.forEach(({ reserva, sesion }) => {
      if (sesion.estadoLogico !== 'completado') return;
      // El colaborador no cobra automáticamente: solo la asignación del tutor
      // (pagosInstructorDia, involucrados o instructorId) y su saldo pendiente.
      asignacionesPendientesInstructor(reserva, instructor.id).forEach((asignacion) => {
        const saldo = saldoAsignacion(asignacion);
        if (!(saldo > 0)) return;
        monto += saldo;
        if (tieneId(reserva?.id)) reservaIds.add(reserva.id);
      });
    });
    monto = redondear2(monto);
    if (monto > 0) {
      comisiones.push({
        staffId: instructor.id,
        nombre: instructor.nombre || instructor.name || '',
        tipo: 'instructor',
        monto,
        reservaIds: [...reservaIds]
      });
    }
  });

  (proveedores || []).forEach((proveedor) => {
    if (!tieneId(proveedor?.id)) return;
    let monto = 0;
    const reservaIds = new Set();
    analisis.forEach(({ reserva, sesion }) => {
      if (sesion.estadoLogico !== 'completado') return;
      construirAsignacionesProveedor(reserva, config).forEach((asignacion) => {
        if (asignacion.pagado === true) return;
        if (!tieneId(asignacion.proveedorId)) return;
        if (String(asignacion.proveedorId) !== String(proveedor.id)) return;
        const parte = numero(asignacion.monto);
        if (!(parte > 0)) return;
        monto += parte;
        if (tieneId(reserva?.id)) reservaIds.add(reserva.id);
      });
    });
    monto = redondear2(monto);
    if (monto > 0) {
      comisiones.push({
        staffId: proveedor.id,
        nombre: proveedor.nombre || proveedor.name || '',
        tipo: 'proveedor',
        monto,
        reservaIds: [...reservaIds]
      });
    }
  });

  const porPagarActores = redondear2(
    comisiones.reduce((acc, comision) => acc + comision.monto, 0)
  );
  const libre = redondear2(cajaCobrada - bloqueadoSesiones - porPagarActores);

  const alertas = [];

  analisis.forEach(({ reserva, sesion }) => {
    const reservaId = sesion.reservaId;
    const montoReserva = numero(reserva?.pagoTotalMoneda) || numero(reserva?.precio);
    const fechaReferencia = fechaClave(reserva?.fecha) || fechaClave(reserva?.fecha2);

    if (sesion.estadoPago === 'Cancelado' && montoReserva > 0) {
      alertas.push({
        tipo: 'cancelada_pago_retenido',
        severidad: 'alta',
        mensaje: `La reserva ${reservaId ?? ''} está cancelada y conserva un pago de ${redondear2(montoReserva).toFixed(2)} ${moneda}.`,
        reservaId
      });
    }

    if (sesion.bloqueada) {
      if (fechaReferencia && fechaReferencia < hoyClave) {
        alertas.push({
          tipo: 'sesion_vencida',
          severidad: 'media',
          mensaje: `La reserva ${reservaId ?? ''} sigue bloqueada y su fecha (${fechaReferencia}) ya pasó.`,
          reservaId
        });
      }
      if (!tieneId(reserva?.instructorId) && !reserva?.pagosInstructorDia) {
        alertas.push({
          tipo: 'sin_tutor',
          severidad: 'alta',
          mensaje: `La reserva ${reservaId ?? ''} está bloqueada y no tiene tutor asignado.`,
          reservaId
        });
      }
      if (reserva?.traeMoto !== true && !tieneId(reserva?.proveedorId)) {
        alertas.push({
          tipo: 'sin_proveedor',
          severidad: 'media',
          mensaje: `La reserva ${reservaId ?? ''} está bloqueada, no incluye moto y no tiene proveedor asignado.`,
          reservaId
        });
      }
    }

    if (sesion.estadoLogico === 'completado' && comisionPendienteDeReserva(reserva, config)) {
      const dias = fechaReferencia ? diasCalendario(fechaReferencia, hoyClave) : null;
      if (dias != null && dias > DIAS_COMISION_VENCIDA) {
        alertas.push({
          tipo: 'comision_vencida',
          severidad: 'media',
          mensaje: `La comisión de la reserva ${reservaId ?? ''} sigue pendiente más de ${DIAS_COMISION_VENCIDA} días después de la sesión.`,
          reservaId
        });
      }
    }
  });

  if (libre < 0) {
    alertas.push({
      tipo: 'caja_libre_negativa',
      severidad: 'alta',
      mensaje: `La caja libre es negativa (${libre.toFixed(2)} ${moneda}).`
    });
  }

  return {
    moneda,
    cajaCobrada,
    bloqueadoSesiones,
    porPagarActores,
    libre,
    periodo,
    sesiones,
    comisiones,
    alertas
  };
};

export const ordenarMovimientos = (movimientos = []) => movimientos
  .map(normalizarMovimiento)
  .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));

export const filtrarMovimientos = (movimientos = [], { tipo = 'todos', categoria = 'todas', desde = '', hasta = '', texto = '' } = {}) => {
  const termino = texto.trim().toLowerCase();
  return ordenarMovimientos(movimientos).filter((mov) => {
    if (tipo !== 'todos' && mov.tipo !== tipo) return false;
    if (categoria !== 'todas' && mov.categoria !== categoria) return false;
    if (desde && mov.fecha < desde) return false;
    if (hasta && mov.fecha > hasta) return false;
    if (termino && !`${mov.descripcionVisible} ${mov.categoriaLabel} ${mov.referencia || ''}`.toLowerCase().includes(termino)) return false;
    return true;
  });
};

export const resumenPorCategoria = (movimientos = []) => {
  const mapa = new Map();
  ordenarMovimientos(movimientos).forEach((mov) => {
    const actual = mapa.get(mov.categoria) || {
      categoria: mov.categoria,
      label: mov.categoriaLabel,
      tipo: mov.tipo,
      cantidad: 0,
      total: 0
    };
    actual.cantidad += 1;
    actual.total += mov.monto;
    mapa.set(mov.categoria, actual);
  });
  return Array.from(mapa.values()).sort((a, b) => b.total - a.total);
};

export const descargarCSV = (nombre, filas = []) => {
  if (!filas.length) return;
  const columnas = Object.keys(filas[0]);
  const escapar = (valor) => `"${String(valor ?? '').replace(/"/g, '""')}"`;
  const contenido = [
    columnas.map(escapar).join(','),
    ...filas.map((fila) => columnas.map((col) => escapar(fila[col])).join(','))
  ].join('\n');
  const blob = new Blob([`\uFEFF${contenido}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${nombre}-${hoyVET()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const montoDe = (monto, moneda) => formatearMonto(monto, moneda);

