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

export const claveMes = (valor) => {
  const fecha = aFecha(valor);
  if (!fecha) return '';
  return fecha.toISOString().slice(0, 7);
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
  deudas = null,
  historico = null,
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

  if (deudas) {
    const listaInst = [...(deudas.deudasInst || [])]
      .sort((a, b) => Number(b.deuda) - Number(a.deuda));
    const listaProv = [...(deudas.deudasProv || [])]
      .sort((a, b) => Number(b.deuda) - Number(a.deuda));
    const formatear = (lista) => lista
      .slice(0, 10)
      .map((item) => {
        const totalReservas = (item.reservaIds || []).length;
        const meses = (item.porMes || []).map((m) => `${m.mes}:${m.reservas}`).join(', ');
        const desde = item.desde ? `; desde ${item.desde}` : '';
        const detalleMeses = meses ? `; ${meses}` : '';
        return `${item.nombre || item.id || 'sin nombre'} ${formatearMonto(item.deuda, moneda)} (${totalReservas} reserva${totalReservas === 1 ? '' : 's'}${desde}${detalleMeses})`;
      })
      .join('; ');
    const totalCalc = Number(deudas.total);
    const total = Number.isFinite(totalCalc) && totalCalc > 0
      ? totalCalc
      : [...listaInst, ...listaProv].reduce((acc, item) => acc + Number(item.deuda || 0), 0);
    lineas.push(`Deuda con tutores (reservas pendientes): ${formatear(listaInst) || 'sin deuda'}`);
    lineas.push(`Deuda con proveedores (asignaciones pendientes): ${formatear(listaProv) || 'sin deuda'}`);
    lineas.push(`Total deuda con staff: ${formatearMonto(total, moneda)}`);
    if (listaInst.length > 10 || listaProv.length > 10) {
      lineas.push('Hay mas deudores ademas de los 10 primeros; pide el detalle completo si se necesita.');
    }
  }

  if (historico?.meses?.length) {
    const resumen = historico.meses
      .slice(0, 6)
      .map((m) => `${m.mes} ing ${formatearMonto(m.ingresos, moneda)} egr ${formatearMonto(m.egresos, moneda)} util ${formatearMonto(m.utilidad, moneda)}`)
      .join(' | ');
    lineas.push(`Historico financiero (${historico.meses.length} meses): ${resumen}`);
    const t = historico.totales || {};
    lineas.push(
      `Totales historicos: ingresos ${formatearMonto(t.ingresos, moneda)} | egresos ${formatearMonto(t.egresos, moneda)} | utilidad ${formatearMonto(t.utilidad, moneda)} | comisiones pagadas tutores ${formatearMonto(t.comisionesTutores, moneda)} | proveedores ${formatearMonto(t.comisionesProveedores, moneda)} | reservas aprobadas ${t.reservasAprobadas || 0} por ${formatearMonto(t.montoAprobado, moneda)}`
    );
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

const redondear2 = (valor) => Math.round((Number(valor) || 0) * 100) / 100;

/**
 * Historial financiero por mes (caja y devengado). No lee Firestore.
 * `movimientos` aporta ingresos/egresos/comisiones pagadas; `reservas`
 * aporta aprobadas y monto devengado. Se limita a los ultimos `meses`.
 */
export function construirHistoricoFinanciero({
  reservas = [],
  movimientos = [],
  config = {},
  meses = 6,
  hoy = new Date(),
} = {}) {
  const base = aFecha(hoy) || new Date();
  const desde = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() - (Math.max(1, meses) - 1), 1));
  const mapa = new Map();
  const bucket = (mes) => {
    if (!mapa.has(mes)) {
      mapa.set(mes, {
        mes,
        ingresos: 0,
        egresos: 0,
        utilidad: 0,
        comisionesTutores: 0,
        comisionesProveedores: 0,
        reservasAprobadas: 0,
        montoAprobado: 0,
      });
    }
    return mapa.get(mes);
  };

  (Array.isArray(movimientos) ? movimientos : []).forEach((mov) => {
    const fecha = aFecha(mov?.fecha);
    if (!fecha || fecha < desde) return;
    const b = bucket(claveMes(fecha));
    const monto = Number(mov?.monto) || 0;
    if (mov?.tipo === 'ingreso') b.ingresos += monto;
    if (mov?.tipo === 'egreso') b.egresos += monto;
    if (mov?.categoria === 'comision_instructor') b.comisionesTutores += monto;
    if (mov?.categoria === 'comision_proveedor') b.comisionesProveedores += monto;
  });

  (Array.isArray(reservas) ? reservas : []).forEach((reserva) => {
    if (reserva?.estadoPago !== 'Aprobado') return;
    const fecha = aFecha(reserva?.fechaCompra ?? reserva?.fecha ?? reserva?.fechaSesion);
    if (!fecha || fecha < desde) return;
    const b = bucket(claveMes(fecha));
    b.reservasAprobadas += 1;
    b.montoAprobado += Number(reserva?.pagoTotalMoneda ?? reserva?.precio) || 0;
  });

  const lista = [...mapa.values()]
    .map((b) => ({ ...b, utilidad: b.ingresos - b.egresos }))
    .sort((a, b) => b.mes.localeCompare(a.mes));

  const totales = lista.reduce(
    (acc, b) => ({
      ingresos: acc.ingresos + b.ingresos,
      egresos: acc.egresos + b.egresos,
      utilidad: acc.utilidad + b.utilidad,
      comisionesTutores: acc.comisionesTutores + b.comisionesTutores,
      comisionesProveedores: acc.comisionesProveedores + b.comisionesProveedores,
      reservasAprobadas: acc.reservasAprobadas + b.reservasAprobadas,
      montoAprobado: acc.montoAprobado + b.montoAprobado,
    }),
    { ingresos: 0, egresos: 0, utilidad: 0, comisionesTutores: 0, comisionesProveedores: 0, reservasAprobadas: 0, montoAprobado: 0 }
  );

  Object.keys(totales).forEach((clave) => {
    totales[clave] = redondear2(totales[clave]);
  });

  return { meses: lista, totales, desde: claveMes(desde) };
}

/**
 * Agrega a cada deudor un desglose de sus reservas pendientes por mes y la
 * fecha de la mas antigua. No recalcula el monto de la deuda.
 */
export function resumirDeudasPorMes(deudas = {}, reservas = [], { maxMeses = 3 } = {}) {
  const porId = new Map((Array.isArray(reservas) ? reservas : []).map((r) => [String(r?.id), r]));
  const detalle = (lista = []) => lista.map((deudor) => {
    const items = (deudor?.reservaIds || [])
      .map((id) => porId.get(String(id)))
      .filter(Boolean);
    const conteo = {};
    items.forEach((reserva) => {
      const mes = claveMes(reserva?.fechaCompra ?? reserva?.fecha ?? reserva?.fechaSesion);
      if (mes) conteo[mes] = (conteo[mes] || 0) + 1;
    });
    const porMes = Object.entries(conteo)
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, maxMeses)
      .map(([mes, total]) => ({ mes, reservas: total }));
    const fechas = items
      .map((reserva) => claveDia(reserva?.fechaCompra ?? reserva?.fecha ?? reserva?.fechaSesion))
      .filter(Boolean)
      .sort();
    return { ...deudor, porMes, desde: fechas[0] || '' };
  });

  return {
    deudasInst: detalle(deudas?.deudasInst),
    deudasProv: detalle(deudas?.deudasProv),
    total: deudas?.total,
  };
}
