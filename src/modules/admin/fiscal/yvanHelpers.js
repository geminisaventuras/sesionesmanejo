// T-207 / F-18.9: helpers puros del panel y contexto de Yvan.
// No leen Firestore, no calculan precios/permisos y no exponen PII de estudiantes.

const DOS_DIAS = 86400000;

const aFecha = (valor) => {
  if (!valor) return null;
  if (valor instanceof Date) return Number.isNaN(valor.getTime()) ? null : valor;
  if (typeof valor?.toDate === 'function') {
    const fecha = valor.toDate();
    return Number.isNaN(fecha?.getTime?.()) ? null : fecha;
  }
  if (typeof valor === 'object' && typeof valor.seconds === 'number') {
    return new Date(valor.seconds * 1000);
  }
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
};

export const claveDia = (valor) => {
  const fecha = aFecha(valor);
  if (!fecha) return '';
  return fecha.toISOString().slice(0, 10);
};

export const diasHasta = (valor, hoy = new Date()) => {
  const fecha = aFecha(valor);
  const base = aFecha(hoy);
  if (!fecha || !base) return null;
  const dias = Math.ceil((fecha.getTime() - base.getTime()) / DOS_DIAS);
  return Object.is(dias, -0) ? 0 : dias;
};

export const formatearMonto = (valor, moneda = 'USD') => {
  const numero = Number(valor);
  const seguro = Number.isFinite(numero) ? numero : 0;
  return `${moneda === 'USD' ? '$' : ''}${seguro.toFixed(2)}${moneda === 'USD' ? '' : ` ${moneda}`}`;
};

/**
 * Clasifica obligaciones fiscales por estado y proximidad.
 * `porVencer` = pendientes con vencimiento en los proximos `diasAviso` dias.
 */
export function resumenObligaciones(obligaciones = [], { hoy = new Date(), diasAviso = 30 } = {}) {
  const lista = Array.isArray(obligaciones) ? obligaciones : [];
  const pendientes = [];
  const vencidas = [];
  const porVencer = [];
  const presentadas = [];

  lista.forEach((obligacion) => {
    const estado = String(obligacion?.estado || 'pendiente').toLowerCase();
    if (estado === 'presentada') {
      presentadas.push(obligacion);
      return;
    }
    const dias = diasHasta(obligacion?.vencimiento, hoy);
    if (dias != null && dias < 0) {
      vencidas.push({ ...obligacion, dias });
      return;
    }
    pendientes.push(obligacion);
    if (dias != null && dias <= diasAviso) porVencer.push({ ...obligacion, dias });
  });

  const proximas = [...vencidas, ...porVencer]
    .sort((a, b) => String(a.vencimiento || '').localeCompare(String(b.vencimiento || '')))
    .slice(0, 5);

  return {
    total: lista.length,
    pendientes: pendientes.length,
    vencidas: vencidas.length,
    porVencer: porVencer.length,
    presentadas: presentadas.length,
    proximas,
  };
}

/**
 * Alertas deterministas para el panel. No usa IA y no inventa datos.
 */
export function construirAlertasYvan({ obligaciones = [], disponibilidad = {}, conciliacion = null, hoy = new Date() } = {}) {
  const alertas = [];
  const resumen = resumenObligaciones(obligaciones, { hoy });

  if (resumen.vencidas > 0) {
    alertas.push({
      tipo: 'fiscal',
      severidad: 'critica',
      titulo: `${resumen.vencidas} obligacion(es) vencida(s)`,
      detalle: 'Revisa el calendario fiscal y registra la presentacion o el comprobante.',
      ruta: '/admin/fiscal/calendario',
    });
  }

  if (resumen.porVencer > 0) {
    alertas.push({
      tipo: 'fiscal',
      severidad: 'alta',
      titulo: `${resumen.porVencer} obligacion(es) por vencer en 30 dias`,
      detalle: 'Prioriza las que tengan fecha mas cercana.',
      ruta: '/admin/fiscal/calendario',
    });
  }

  const libre = Number(disponibilidad?.libre);
  const caja = Number(disponibilidad?.cajaCobrada);
  if (Number.isFinite(libre) && libre < 0) {
    alertas.push({
      tipo: 'finanzas',
      severidad: 'critica',
      titulo: 'El dinero libre esta en negativo',
      detalle: `Caja ${formatearMonto(caja)} frente a compromisos por ${formatearMonto(Math.abs(libre))}.`,
      ruta: '/admin/finanzas/disponibilidad',
    });
  } else if (Number.isFinite(libre) && Number.isFinite(caja) && caja > 0 && libre < caja * 0.1) {
    alertas.push({
      tipo: 'finanzas',
      severidad: 'media',
      titulo: 'Poco margen libre para operar',
      detalle: `Solo ${formatearMonto(libre)} libres de ${formatearMonto(caja)} cobrados.`,
      ruta: '/admin/finanzas/disponibilidad',
    });
  }

  const diferencia = Number(conciliacion?.diferencia);
  if (Number.isFinite(diferencia) && Math.abs(diferencia) >= 0.01) {
    alertas.push({
      tipo: 'conciliacion',
      severidad: 'media',
      titulo: 'Diferencia entre ingresos aprobados y caja',
      detalle: `Hay ${formatearMonto(Math.abs(diferencia))} por conciliar.`,
      ruta: '/admin/finanzas/ingresos',
    });
  }

  return alertas;
}

/**
 * Series listas para renderizar sin libreria de graficos.
 */
export function construirGraficosYvan({ resumen = {}, disponibilidad = {}, obligaciones = [], hoy = new Date() } = {}) {
  const ingresos = Number(resumen?.ingresosCaja) || 0;
  const egresos = Number(resumen?.egresosCaja) || 0;
  const caja = Number(disponibilidad?.cajaCobrada) || 0;
  const bloqueado = Number(disponibilidad?.bloqueadoSesiones) || 0;
  const porPagar = Number(disponibilidad?.porPagarActores) || 0;
  const fiscales = resumenObligaciones(obligaciones, { hoy });

  return {
    ingresosEgresos: [
      { label: 'Ingresos', valor: ingresos, tono: 'positivo' },
      { label: 'Egresos', valor: egresos, tono: 'negativo' },
    ],
    caja: [
      { label: 'Caja cobrada', valor: caja, tono: 'positivo' },
      { label: 'Bloqueado', valor: bloqueado, tono: 'aviso' },
      { label: 'Por pagar', valor: porPagar, tono: 'negativo' },
    ],
    obligaciones: [
      { label: 'Vencidas', valor: fiscales.vencidas, tono: 'negativo' },
      { label: 'Por vencer', valor: fiscales.porVencer, tono: 'aviso' },
      { label: 'Presentadas', valor: fiscales.presentadas, tono: 'positivo' },
    ],
  };
}

/**
 * Contexto compacto para el modelo. Solo datos del negocio; nunca listas de
 * estudiantes ni identificadores personales.
 */
export function construirContextoYvan({
  perfil = null,
  tasas = [],
  obligaciones = [],
  resumen = {},
  disponibilidad = {},
  conciliacion = null,
  alertas = [],
  configFinanciera = null,
  comisiones = null,
  cursos = [],
  tasasConfig = null,
  metodosPago = [],
  hoy = new Date(),
} = {}) {
  const fiscales = resumenObligaciones(obligaciones, { hoy });
  const tasasVigentes = (Array.isArray(tasas) ? tasas : [])
    .filter((tasa) => tasa?.vigente !== false)
    .slice(0, 12)
    .map((tasa) => `${tasa.tipo || 'tasa'}=${tasa.valor}${tasa.moneda ? ` ${tasa.moneda}` : ''} (${tasa.fuente || 'sin fuente'})`);

  const lineas = [
    `Fecha: ${claveDia(hoy)}`,
    `Perfil fiscal: ${perfil?.razonSocial || 'sin razon social'} | RIF: ${perfil?.rif?.numero || 'pendiente'} | RNE: ${perfil?.rne?.numero || 'pendiente'}`,
    `Tasas vigentes: ${tasasVigentes.join('; ') || 'sin tasas registradas'}`,
    `Obligaciones: ${fiscales.total} total, ${fiscales.vencidas} vencidas, ${fiscales.porVencer} por vencer, ${fiscales.presentadas} presentadas`,
    `Finanzas del periodo: ingresos ${formatearMonto(resumen?.ingresosCaja)}, egresos ${formatearMonto(resumen?.egresosCaja)}, utilidad ${formatearMonto(resumen?.utilidadCaja)}`,
    `Disponibilidad: caja ${formatearMonto(disponibilidad?.cajaCobrada)}, bloqueado ${formatearMonto(disponibilidad?.bloqueadoSesiones)}, por pagar ${formatearMonto(disponibilidad?.porPagarActores)}, libre ${formatearMonto(disponibilidad?.libre)}`,
  ];

  const moneda = configFinanciera?.monedaPagoStaff || configFinanciera?.moneda || 'USD';
  if (configFinanciera) {
    const iva = configFinanciera?.iva || {};
    lineas.push(`Config financiera: moneda ${moneda} | pago proveedor por sesion ${formatearMonto(configFinanciera?.pagoProveedor, moneda)} | IVA ${iva.activo ? `${iva.tasa}% activo` : 'no activo'}`);
  }

  if (tasasConfig) {
    const tasa = (valor) => {
      const numero = Number(valor);
      return Number.isFinite(numero) && numero > 0 ? numero.toFixed(2) : 'sin dato';
    };
    lineas.push(
      `Tasas configuradas para calculos: USD (BCV) ${tasa(tasasConfig.tasaUSD)} | EUR ${tasa(tasasConfig.tasaEUR)} | USDT ${tasa(tasasConfig.tasaUSDT)} | moneda de cobro ${tasasConfig.monedaCobroClientes || 'sin dato'} | fuente ${tasasConfig.fuenteTasas || 'sin dato'} | modo ${tasasConfig.modoTasas || 'sin dato'}`
    );
  }

  const metodos = (Array.isArray(metodosPago) ? metodosPago : [])
    .filter((metodo) => metodo && metodo.activo !== false)
    .sort((a, b) => (Number(a.orden) || 99) - (Number(b.orden) || 99))
    .map((metodo) => String(metodo.nombre || '').trim())
    .filter(Boolean);
  lineas.push(`Modalidades de pago activas: ${metodos.join('; ') || 'sin metodos activos registrados'}`);

  if (comisiones) {
    lineas.push(
      `Comisiones: devengadas ${formatearMonto(comisiones.devengadas, moneda)} | por pagar ${formatearMonto(comisiones.porPagar, moneda)} | por pagar tutores ${formatearMonto(comisiones.tutores, moneda)} | por pagar proveedores ${formatearMonto(comisiones.proveedores, moneda)}`
    );
    if (comisiones.pagadoTutores != null || comisiones.pagadoProveedores != null) {
      lineas.push(`Comisiones pagadas del periodo: tutores ${formatearMonto(comisiones.pagadoTutores, moneda)} | proveedores ${formatearMonto(comisiones.pagadoProveedores, moneda)}`);
    }
    if (comisiones.promedioTutores != null || comisiones.promedioProveedores != null) {
      lineas.push(`Comision promedio por sesion aprobada: tutor ${formatearMonto(comisiones.promedioTutores, moneda)} | proveedor ${formatearMonto(comisiones.promedioProveedores, moneda)}`);
    }
  }

  const catalogo = (Array.isArray(cursos) ? cursos : [])
    .filter((curso) => curso && curso.activo !== false)
    .slice(0, 10)
    .map((curso) => `${curso.nombre || 'curso'} ${formatearMonto(curso.precioBase, moneda)}`);
  if (catalogo.length > 0) {
    lineas.push(`Precios de cursos activos (lo que paga el estudiante): ${catalogo.join('; ')}`);
  }

  if (conciliacion) {
    lineas.push(`Conciliacion: aprobado ${formatearMonto(conciliacion.ingresosAprobados)}, caja reservas ${formatearMonto(conciliacion.cajaReservas)}, diferencia ${formatearMonto(conciliacion.diferencia)}`);
  }
  if (alertas.length > 0) {
    lineas.push(`Alertas abiertas: ${alertas.map((a) => a.titulo).join(' | ')}`);
  }

  return lineas.join('\n');
}

export function normalizarHistorialYvan(historial = [], maximo = 8) {
  if (!Array.isArray(historial)) return [];
  return historial
    .slice(-maximo)
    .map((turno) => ({
      rol: turno?.rol === 'usuario' ? 'usuario' : 'asistente',
      texto: String(turno?.texto || '').slice(0, 800),
    }))
    .filter((turno) => turno.texto.trim().length > 0);
}
