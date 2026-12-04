// @build: 2026-12-04 | id: T-205-F18-UI | desc: Helpers puros de la Oficina Virtual YVAN (estados, validación y CSV)
// Sin Firestore, sin DOM y sin PII: se puede probar con node --test.
// El módulo fiscal NO calcula precios, comisiones ni impuestos; solo ordena,
// valida y presenta datos configurados por admin/fiscal.

export const DIAS_ALERTA_RNE = Object.freeze([90, 60, 30]);
export const DIAS_ALERTA_RIF = 30;

// Valor inicial sugerido para IVA en la UI. Nunca se persiste sin fuente y
// fecha de vigencia, y jamás se usa para calcular precios.
export const IVA_SUGERIDO_INICIAL = 16;

export const TIPOS_TASA = Object.freeze(['IVA', 'Parafiscal', 'IGTF', 'ISLR', 'U.T.', 'Otro']);
export const MONEDAS_TASA = Object.freeze(['', 'VES', 'USD', 'EUR', 'USDT']);

// Reporte de parafiscales: solo estructura. No hay montos, tasas ni umbrales
// validados; se completan cuando exista nómina confirmada y criterio del asesor.
export const PARAFISCALES_REPORTE = Object.freeze([
  { id: 'ivss', nombre: 'IVSS / SSO' },
  { id: 'rpe', nombre: 'RPE' },
  { id: 'inces', nombre: 'INCES' },
  { id: 'faov', nombre: 'FAOV / BANAVIH' },
  { id: 'lppss', nombre: 'LPPSS' },
  { id: 'fona', nombre: 'FONA' },
  { id: 'lodafef', nombre: 'LODAFEF' },
  { id: 'fonacit', nombre: 'FONACIT' },
].map((item) => Object.freeze({
  ...item,
  base: 'Nómina confirmada',
  tasa: 'Por definir',
  umbral: 'Por definir',
  periodicidad: 'Por definir',
})));

export const NOTAS_FISCALES = Object.freeze([
  'IVA 16% por defecto, con fuente y vigencia. No hay exención educativa sin registro ministerial.',
  'IGTF: el RNE no lo percibe. El 3% solo se soporta al pagar en divisas a un SPE y no es deducible.',
  'Packs: el 16% se aplica sobre el total del pack.',
  'USD se convierte a Bs con la tasa BCV vigente.',
]);

export const PENDIENTES_FISCALES = Object.freeze([
  { id: 'rif', titulo: 'Número y fecha de RIF', detalle: 'Carga el número y la fecha de la planilla/solicitud.' },
  { id: 'constanciaRif', titulo: 'Constancia digital de RIF', detalle: 'Referencia de la constancia emitida por el SENIAT.' },
  { id: 'codigosActividad', titulo: 'Códigos de actividad', detalle: 'Confirma la actividad económica (8549 es solo el valor inicial).' },
  { id: 'registroMinisterial', titulo: 'Registro ministerial educativo', detalle: 'Sin este registro se mantiene el IVA 16%.' },
  { id: 'modeloFacturacion', titulo: 'Modelo de facturación y cobro', detalle: 'Definir quién factura, quién cobra y cómo se emite.' },
  { id: 'nominaTutores', titulo: 'Nómina y calificación de tutores', detalle: 'Sin nómina confirmada no se liquidan parafiscales.' },
  { id: 'cuentasBcv', titulo: 'Cuentas, moneda y tasa BCV', detalle: 'Confirmar cuentas y la conversión USD → Bs por BCV.' },
  { id: 'conversionCA', titulo: 'Conversión a C.A.', detalle: 'Checklist societario; el RIF no se hereda sin constancia.' },
  { id: 'iaeMunicipal', titulo: 'IAE municipal', detalle: 'Registro e impuesto de actividades económicas del municipio.' },
  { id: 'serieFacturas', titulo: 'Serie y numeración de facturas', detalle: 'Definir serie, numeración y control antes de habilitar facturación.' },
]);

const MS_DIA = 86400000;
const RE_FECHA_DIA = /^(\d{4})-(\d{2})-(\d{2})/;

const dosDigitos = (valor) => String(valor).padStart(2, '0');

/** Convierte Date, Timestamp de Firestore o 'YYYY-MM-DD' a un Date UTC a mediodía. */
export function parseFechaDia(valor) {
  if (!valor) return null;
  if (valor instanceof Date) {
    if (Number.isNaN(valor.getTime())) return null;
    return new Date(Date.UTC(valor.getFullYear(), valor.getMonth(), valor.getDate(), 12));
  }
  if (typeof valor?.toDate === 'function') return parseFechaDia(valor.toDate());
  if (typeof valor === 'string') {
    const coincidencia = RE_FECHA_DIA.exec(valor.trim());
    if (!coincidencia) return null;
    const [anio, mes, dia] = coincidencia.slice(1).map(Number);
    const fecha = new Date(Date.UTC(anio, mes - 1, dia, 12));
    return Number.isNaN(fecha.getTime()) ? null : fecha;
  }
  return null;
}

/** Devuelve 'YYYY-MM-DD' o null. */
export function claveFecha(valor) {
  const fecha = parseFechaDia(valor);
  if (!fecha) return null;
  return `${fecha.getUTCFullYear()}-${dosDigitos(fecha.getUTCMonth() + 1)}-${dosDigitos(fecha.getUTCDate())}`;
}

/** Días de calendario entre hoy y la fecha objetivo (negativo si ya pasó). */
export function diasHasta(objetivo, hoy) {
  const fin = parseFechaDia(objetivo);
  const inicio = parseFechaDia(hoy);
  if (!fin || !inicio) return null;
  return Math.round((fin.getTime() - inicio.getTime()) / MS_DIA);
}

export function formatearFechaCorta(valor) {
  const fecha = parseFechaDia(valor);
  if (!fecha) return 'Sin fecha';
  return fecha.toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' });
}

// Suma días hábiles (lunes a viernes). [POR VERIFICAR] feriados oficiales:
// hoy no se descuentan porque cambian por decreto y no están modelados.
export function sumarDiasHabiles(valor, dias) {
  const inicio = parseFechaDia(valor);
  const cantidad = Number(dias);
  if (!inicio || !Number.isFinite(cantidad) || cantidad < 0) return null;
  let cursor = new Date(inicio.getTime());
  let restantes = Math.floor(cantidad);
  while (restantes > 0) {
    cursor = new Date(cursor.getTime() + MS_DIA);
    const diaSemana = cursor.getUTCDay();
    if (diaSemana !== 0 && diaSemana !== 6) restantes -= 1;
  }
  return cursor;
}

/**
 * Plazo de inscripción del RIF: 30 días hábiles desde `fechaSolicitud`.
 * El RIF es permanente; esto NO es un vencimiento del RIF.
 */
export function plazoInscripcionRif(rif, hoy) {
  const titulo = 'Plazo de inscripción RIF (30 días hábiles)';
  const venceFecha = sumarDiasHabiles(rif?.fechaSolicitud, DIAS_ALERTA_RIF);
  if (!venceFecha) {
    return { clave: 'sin_fecha', titulo, dias: null, vence: null, etiqueta: 'Sin fecha de solicitud' };
  }
  const vence = claveFecha(venceFecha);
  const dias = diasHasta(venceFecha, hoy);
  if (dias === null) {
    return { clave: 'sin_fecha', titulo, dias: null, vence, etiqueta: 'Sin fecha de referencia' };
  }
  if (dias < 0) {
    return { clave: 'vencido', titulo, dias, vence, etiqueta: `Plazo vencido · ${Math.abs(dias)} d` };
  }
  return { clave: 'en_plazo', titulo, dias, vence, etiqueta: `En plazo · ${dias} d` };
}

/**
 * Pendientes fiscales visibles. Solo marca `hecho` cuando el dato existe en
 * `privada.fiscal`; las decisiones legales sin campo siguen pendientes.
 */
export function construirPendientesFiscales(perfil) {
  const datos = normalizarPerfilFiscal(perfil);
  const rif = datos.identificadores.rif;
  const actividad = datos.perfil.actividad;
  const hechos = {
    rif: Boolean(String(rif.numero || '').trim() && String(rif.fechaSolicitud || '').trim()),
    constanciaRif: Boolean(String(rif.constancia || '').trim()),
    codigosActividad: Boolean(String(actividad.descripcion || '').trim()) && actividad.estado !== 'pendiente_validacion',
    conversionCA: datos.conversionCA.estado === 'completada',
  };
  return PENDIENTES_FISCALES.map((item) => ({ ...item, hecho: Boolean(hechos[item.id]) }));
}

export function pendientesFiscalesAbiertos(perfil) {
  return construirPendientesFiscales(perfil).filter((item) => !item.hecho);
}

// Perfil inicial: fechas conocidas del RNE y RIF en trámite según ADR-033.
// El número de RNE/RIF queda vacío para que lo complete el operador; no se
// inventan identificadores ni montos.
export function perfilFiscalInicial() {
  return {
    perfil: {
      razonSocial: '',
      domicilio: '',
      regimen: '',
      condicion: 'EMPRENDEDOR',
      actividad: { codigo: '8549', descripcion: '', estado: 'pendiente_validacion' },
    },
    identificadores: {
      rne: { numero: '', emision: '2026-11-17', vencimiento: '2029-11-17', estado: 'vigente' },
      rif: { numero: '', estado: 'pendiente', fechaSolicitud: '2026-12-01', constancia: '' },
    },
    alertas: { dias: [...DIAS_ALERTA_RNE], rifDias: DIAS_ALERTA_RIF },
    conversionCA: {
      estado: 'pendiente',
      rifHeredado: false,
      checklist: {
        documentacionSocietaria: false,
        actaConstitutiva: false,
        constanciaSeniat: false,
        rifCA: false,
        confirmacionAsesor: false,
      },
    },
  };
}

/** Fusiona el documento `fiscal` existente con los valores por defecto. */
export function normalizarPerfilFiscal(fiscal) {
  const base = perfilFiscalInicial();
  if (!fiscal || typeof fiscal !== 'object') return base;
  const perfil = fiscal.perfil || {};
  const identificadores = fiscal.identificadores || {};
  const conversionCA = fiscal.conversionCA || {};
  return {
    ...base,
    ...fiscal,
    perfil: {
      ...base.perfil,
      ...perfil,
      actividad: { ...base.perfil.actividad, ...(perfil.actividad || {}) },
    },
    identificadores: {
      rne: { ...base.identificadores.rne, ...(identificadores.rne || {}) },
      rif: { ...base.identificadores.rif, ...(identificadores.rif || {}) },
    },
    alertas: { ...base.alertas, ...(fiscal.alertas || {}) },
    conversionCA: {
      ...base.conversionCA,
      ...conversionCA,
      checklist: { ...base.conversionCA.checklist, ...(conversionCA.checklist || {}) },
    },
  };
}

export function estadoRne(rne, hoy) {
  const dias = diasHasta(rne?.vencimiento, hoy);
  if (dias === null) return { clave: 'sin_datos', dias: null, etiqueta: 'Sin vencimiento' };
  if (dias < 0) return { clave: 'vencido', dias, etiqueta: 'Vencido' };
  if (dias <= 90) return { clave: 'por_vencer', dias, etiqueta: `Por vencer · ${dias} d` };
  return { clave: 'vigente', dias, etiqueta: 'Vigente' };
}

export function estadoRif(rif) {
  const estado = String(rif?.estado || 'pendiente');
  if (estado === 'activo') return { clave: 'activo', etiqueta: 'Activo' };
  if (estado === 'baja') return { clave: 'baja', etiqueta: 'Baja' };
  return { clave: 'pendiente_validacion', etiqueta: 'Pendiente de validación' };
}

/** Alertas 90/60/30 del RNE. Devuelve todas con su estado para pintar chips. */
export function alertasRne(rne, hoy) {
  const dias = diasHasta(rne?.vencimiento, hoy);
  return DIAS_ALERTA_RNE.map((umbral) => ({
    umbral,
    activa: dias !== null && dias >= 0 && dias <= umbral,
    vencido: dias !== null && dias < 0,
    dias,
  }));
}

export function validarPerfil(perfil) {
  const errores = {};
  const razon = String(perfil?.perfil?.razonSocial || '').trim();
  if (razon.length < 3) errores['perfil.razonSocial'] = 'Escribe la razón social (mínimo 3 caracteres).';

  const rne = perfil?.identificadores?.rne || {};
  if (rne.emision && rne.vencimiento && String(rne.emision) >= String(rne.vencimiento)) {
    errores['identificadores.rne.vencimiento'] = 'El vencimiento debe ser posterior a la emisión.';
  }

  const rifNumero = String(perfil?.identificadores?.rif?.numero || '').trim();
  if (rifNumero && !/^[VEJPGvejpg]-?\d{8}-?\d$/.test(rifNumero)) {
    errores['identificadores.rif.numero'] = 'Formato esperado: J-12345678-9.';
  }

  const codigo = String(perfil?.perfil?.actividad?.codigo || '').trim();
  if (codigo && !/^\d{2,6}$/.test(codigo)) {
    errores['perfil.actividad.codigo'] = 'El código de actividad debe ser numérico (2 a 6 dígitos).';
  }

  return { ok: Object.keys(errores).length === 0, errores };
}

export function validarTasa(form) {
  const errores = {};
  const tipo = String(form?.tipo || '').trim();
  if (!tipo) errores.tipo = 'Selecciona el tipo de tasa.';
  if (tipo.length > 60) errores.tipo = 'Máximo 60 caracteres.';

  const valor = Number(form?.valor);
  if (String(form?.valor ?? '').trim() === '' || !Number.isFinite(valor) || valor < 0) {
    errores.valor = 'El valor debe ser un número mayor o igual a 0.';
  }

  const fuente = String(form?.fuente || '').trim();
  if (!fuente) errores.fuente = 'Indica la fuente (Gaceta, SENIAT, BCV…).';
  if (fuente.length > 300) errores.fuente = 'Máximo 300 caracteres.';

  if (!form?.fechaVigencia) errores.fechaVigencia = 'Indica desde cuándo rige.';

  const moneda = String(form?.moneda || '').trim();
  if (moneda.length > 10) errores.moneda = 'Máximo 10 caracteres.';

  if (String(form?.notas || '').length > 500) errores.notas = 'Máximo 500 caracteres.';

  return { ok: Object.keys(errores).length === 0, errores };
}

export function validarObligacion(form) {
  const errores = {};
  const tipo = String(form?.tipo || '').trim();
  if (!tipo) errores.tipo = 'Indica el tipo de obligación.';
  if (tipo.length > 80) errores.tipo = 'Máximo 80 caracteres.';

  const periodo = String(form?.periodo || '').trim();
  if (!periodo) errores.periodo = 'Indica el período (ej. 2026-12 o 2026).';
  if (periodo.length > 40) errores.periodo = 'Máximo 40 caracteres.';

  if (!form?.vencimiento) errores.vencimiento = 'Indica la fecha de vencimiento.';

  if (String(form?.notas || '').length > 500) errores.notas = 'Máximo 500 caracteres.';
  if (String(form?.comprobante || '').length > 300) errores.comprobante = 'Máximo 300 caracteres.';

  return { ok: Object.keys(errores).length === 0, errores };
}

/** Estado visible: una obligación pendiente cuya fecha ya pasó se muestra vencida. */
export function estadoObligacion(obligacion, hoy) {
  const estado = String(obligacion?.estado || 'pendiente');
  if (estado === 'presentada') return 'presentada';
  if (estado === 'vencida') return 'vencida';
  const dias = diasHasta(obligacion?.vencimiento, hoy);
  if (dias !== null && dias < 0) return 'vencida';
  return 'pendiente';
}

export function ordenarTasas(tasas = []) {
  return [...tasas].sort((a, b) => {
    const tipo = String(a?.tipo || '').localeCompare(String(b?.tipo || ''), 'es');
    if (tipo !== 0) return tipo;
    const fechaA = claveFecha(a?.fechaVigencia) || '';
    const fechaB = claveFecha(b?.fechaVigencia) || '';
    return fechaB.localeCompare(fechaA);
  });
}

export function ordenarObligaciones(obligaciones = []) {
  return [...obligaciones].sort((a, b) => {
    const fechaA = claveFecha(a?.vencimiento) || '9999-12-31';
    const fechaB = claveFecha(b?.vencimiento) || '9999-12-31';
    return fechaA.localeCompare(fechaB);
  });
}

export function proximasObligaciones(obligaciones = [], hoy, limite = 3) {
  return ordenarObligaciones(obligaciones)
    .filter((obligacion) => estadoObligacion(obligacion, hoy) !== 'presentada')
    .slice(0, limite);
}

export function filtrarAuditoria(registros = [], { entidad = '', desde = '', hasta = '' } = {}) {
  const entidadBuscada = String(entidad || '').trim();
  return [...registros]
    .filter((registro) => {
      if (entidadBuscada && String(registro?.entidad || '') !== entidadBuscada) return false;
      const fecha = claveFecha(registro?.createdAt);
      if (desde && (!fecha || fecha < desde)) return false;
      if (hasta && (!fecha || fecha > hasta)) return false;
      return true;
    })
    .sort((a, b) => {
      const fechaA = claveFecha(a?.createdAt) || '';
      const fechaB = claveFecha(b?.createdAt) || '';
      return fechaB.localeCompare(fechaA);
    });
}

export function entidadesAuditoria(registros = []) {
  return [...new Set(registros.map((registro) => String(registro?.entidad || '').trim()).filter(Boolean))].sort();
}

const csvSeguro = (valor) => {
  const texto = valor === null || valor === undefined ? '' : String(valor);
  return /[",\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
};

export function construirCsv(cabeceras = [], filas = []) {
  return [cabeceras, ...filas].map((fila) => fila.map(csvSeguro).join(',')).join('\r\n');
}

// Exportaciones sin PII: no incluyen uid, nombres, correos ni teléfonos.
export function csvTasas(tasas = []) {
  const filas = ordenarTasas(tasas).map((tasa) => [
    tasa?.tipo || '',
    tasa?.valor ?? '',
    tasa?.moneda || '',
    tasa?.fuente || '',
    claveFecha(tasa?.fechaVigencia) || '',
    claveFecha(tasa?.fechaFin) || '',
    tasa?.vigente ? 'sí' : 'no',
    tasa?.notas || '',
  ]);
  return construirCsv(
    ['Tipo', 'Valor', 'Moneda', 'Fuente', 'Vigencia desde', 'Vigencia hasta', 'Vigente', 'Notas'],
    filas
  );
}

export function csvObligaciones(obligaciones = [], hoy) {
  const filas = ordenarObligaciones(obligaciones).map((obligacion) => [
    obligacion?.tipo || '',
    obligacion?.periodo || '',
    claveFecha(obligacion?.vencimiento) || '',
    estadoObligacion(obligacion, hoy),
    obligacion?.comprobante || '',
    obligacion?.notas || '',
  ]);
  return construirCsv(
    ['Tipo', 'Período', 'Vencimiento', 'Estado', 'Comprobante', 'Notas'],
    filas
  );
}

export function csvAuditoria(registros = [], filtros = {}) {
  const filas = filtrarAuditoria(registros, filtros).map((registro) => [
    claveFecha(registro?.createdAt) || '',
    registro?.entidad || '',
    registro?.entidadId || '',
    registro?.campo || '',
    registro?.valorAnterior ?? '',
    registro?.valorNuevo ?? '',
    registro?.actorRol || '',
    registro?.origen || '',
  ]);
  return construirCsv(
    ['Fecha', 'Entidad', 'ID entidad', 'Campo', 'Valor anterior', 'Valor nuevo', 'Rol', 'Origen'],
    filas
  );
}

/** Descarga un CSV en el navegador. Devuelve false en SSR/tests. */
export function descargarCsv(nombre, contenido) {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return false;
  const blob = new Blob(['\ufeff' + contenido], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.rel = 'noopener';
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
  return true;
}
