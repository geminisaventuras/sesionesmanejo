// @build: 2026-12-03 | id: FINANCE-DISPONIBILIDAD | desc: Dinero bloqueado vs libre, desglose por período con corte operativo (T-199 / FT-103 / T-200)
import { useContext, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle, ArrowDownLeft, ArrowUpRight, BarChart3, Download, Lock, PiggyBank, PlusCircle, Receipt, Users, Wallet
} from 'lucide-react';
import { AppContext } from '../../../context/AppContextValue';
import { formatearMonto, formatearNumero } from '../../shared/utils/currency';
import { FinBadge, FinEmpty, FinKpi, FinSection } from './components/FinanceUI';
import FinanceMovementModal from './components/FinanceMovementModal';
import { aplicarCorte, calcularDisponibilidad, descargarCSV, hoyVET, rangoPeriodo } from './financeUtils';
import { formatearFechaCorte, useFinanceCorte } from './useFinanceCorte';

const ETIQUETAS_ESTADO = {
  asignada: 'Asignada',
  en_curso: 'En curso',
  ausente: 'Ausente',
  tiempo_pendiente: 'Tiempo pendiente',
  completado: 'Completada',
  cancelada: 'Cancelada',
  cancelado: 'Cancelada'
};

const TONO_SEVERIDAD = { alta: 'rose', media: 'amber', baja: 'slate' };
const ETIQUETA_SEVERIDAD = { alta: 'Alta', media: 'Media', baja: 'Baja' };

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const PERIODOS = [
  { clave: 'mes_actual', label: 'Este mes' },
  { clave: 'mes_anterior', label: 'Mes anterior' },
  { clave: 'anio', label: 'Este año' },
  { clave: 'todo', label: 'Todo' },
  { clave: 'personalizado', label: 'Personalizado' }
];

const formatearFecha = (valor) => {
  if (!valor) return '—';
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(valor));
  if (!coincidencia) return String(valor);
  const [, anio, mes, dia] = coincidencia;
  return `${dia}/${mes}/${anio}`;
};

const etiquetaRango = (clave, rango) => {
  if (clave === 'todo') return 'Todo el historial';
  if (clave === 'personalizado') {
    if (!rango.desde && !rango.hasta) return 'Todo el historial';
    return `${rango.desde ? formatearFecha(rango.desde) : 'Inicio'} – ${rango.hasta ? formatearFecha(rango.hasta) : 'Hoy'}`;
  }
  if (clave === 'anio') return rango.desde ? `Año ${rango.desde.slice(0, 4)}` : 'Este año';
  if (rango.desde) {
    const [anio, mes] = rango.desde.split('-');
    const nombre = MESES[Number(mes) - 1];
    if (nombre) return `${nombre} ${anio}`;
  }
  return rango.label;
};

const fechaEfectivaSesion = (sesion) => {
  const a = sesion.fecha;
  const b = sesion.fecha2;
  if (!a) return b || null;
  if (!b) return a;
  return a >= b ? a : b;
};

const montoBs = (valor) => `Bs. ${formatearNumero(valor)}`;

const FinanceDisponibilidad = () => {
  const { reservas, cursos, instructores, proveedores, movimientos, config, saveMovimiento } = useContext(AppContext);
  const navigate = useNavigate();
  const [periodoClave, setPeriodoClave] = useState('mes_actual');
  const [desdePersonalizado, setDesdePersonalizado] = useState('');
  const [hastaPersonalizado, setHastaPersonalizado] = useState('');
  const [filtroBloqueo, setFiltroBloqueo] = useState('todas');
  const [modal, setModal] = useState(null);
  const moneda = config?.monedaPagoStaff || 'USD';
  const hoyClave = useMemo(() => hoyVET(), []);
  const { corte, verHistorico } = useFinanceCorte();

  const rango = useMemo(
    () => rangoPeriodo(periodoClave, { desde: desdePersonalizado, hasta: hastaPersonalizado }),
    [periodoClave, desdePersonalizado, hastaPersonalizado]
  );

  const reservasOperativas = useMemo(
    () => (verHistorico ? reservas : aplicarCorte(reservas, corte, { campo: 'fechaCompra' })),
    [reservas, verHistorico, corte]
  );
  const movimientosOperativos = useMemo(
    () => (verHistorico ? movimientos : aplicarCorte(movimientos, corte, { campo: 'fecha' })),
    [movimientos, verHistorico, corte]
  );

  const rangoEfectivo = useMemo(() => {
    if (verHistorico) return { desde: null, hasta: null };
    const fechaCorte = corte?.fecha || null;
    if (!fechaCorte) return { desde: rango.desde, hasta: rango.hasta };
    const desde = rango.desde && rango.desde > fechaCorte ? rango.desde : fechaCorte;
    return { desde, hasta: rango.hasta };
  }, [verHistorico, corte, rango.desde, rango.hasta]);

  const disponibilidadOperativa = useMemo(
    () => calcularDisponibilidad({
      reservas: reservasOperativas,
      instructores,
      proveedores,
      movimientos: movimientosOperativos,
      config,
      desde: corte?.fecha || null,
      hasta: hoyClave
    }),
    [reservasOperativas, instructores, proveedores, movimientosOperativos, config, corte?.fecha, hoyClave]
  );

  const disponibilidadPeriodo = useMemo(
    () => calcularDisponibilidad({
      reservas: reservasOperativas,
      instructores,
      proveedores,
      movimientos: movimientosOperativos,
      config,
      desde: verHistorico ? null : rango.desde,
      hasta: verHistorico ? null : rango.hasta
    }),
    [reservasOperativas, instructores, proveedores, movimientosOperativos, config, verHistorico, rango.desde, rango.hasta]
  );

  // En histórico el período usa todo el rango, así que es la disponibilidad histórica completa.
  const disponibilidadHistorica = verHistorico ? disponibilidadPeriodo : null;

  const reservaPorId = useMemo(
    () => new Map((reservas || []).map((reserva) => [String(reserva.id), reserva])),
    [reservas]
  );
  const cursoPorId = useMemo(
    () => new Map((cursos || []).map((curso) => [String(curso.id), curso])),
    [cursos]
  );
  const instructorPorId = useMemo(
    () => new Map((instructores || []).map((item) => [String(item.id), item])),
    [instructores]
  );
  const proveedorPorId = useMemo(
    () => new Map((proveedores || []).map((item) => [String(item.id), item])),
    [proveedores]
  );

  const pagoVESDe = (reservaId) => {
    if (reservaId == null) return null;
    const valor = Number(reservaPorId.get(String(reservaId))?.pagoTotalVES);
    return Number.isFinite(valor) && valor > 0 ? valor : null;
  };

  const nombreCurso = (cursoId) => {
    if (cursoId == null || cursoId === '') return '—';
    return cursoPorId.get(String(cursoId))?.nombre || String(cursoId);
  };

  const nombreInstructor = (instructorId) => {
    if (instructorId == null || instructorId === '') return '—';
    const instructor = instructorPorId.get(String(instructorId));
    if (!instructor) return '—';
    return `${instructor.nombre || ''} ${instructor.apellido || ''}`.trim() || String(instructorId);
  };

  const nombreProveedor = (proveedorId) => {
    if (proveedorId == null || proveedorId === '') return '—';
    const proveedor = proveedorPorId.get(String(proveedorId));
    if (!proveedor) return '—';
    return `${proveedor.nombre || ''} ${proveedor.apellido || ''}`.trim() || String(proveedorId);
  };

  const estadoTexto = (sesion) => ETIQUETAS_ESTADO[sesion.estadoLogico] || sesion.motivo || sesion.estadoLogico || '—';

  const bloqueadas = useMemo(
    () => disponibilidadOperativa.sesiones
      .filter((sesion) => sesion.bloqueada)
      .sort((a, b) => String(a.fecha || a.fecha2 || '').localeCompare(String(b.fecha || b.fecha2 || ''))),
    [disponibilidadOperativa.sesiones]
  );

  const bloqueadasVencidas = useMemo(
    () => bloqueadas.filter((sesion) => {
      const fecha = fechaEfectivaSesion(sesion);
      return Boolean(fecha) && fecha < hoyClave;
    }),
    [bloqueadas, hoyClave]
  );

  const bloqueadasVisibles = filtroBloqueo === 'vencidas' ? bloqueadasVencidas : bloqueadas;

  const bloqueadoBs = useMemo(() => {
    let total = 0;
    let conMonto = 0;
    bloqueadas.forEach((sesion) => {
      const valor = pagoVESDe(sesion.reservaId);
      if (valor != null) {
        total += valor;
        conMonto += 1;
      }
    });
    return { total, conMonto };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bloqueadas, reservaPorId]);

  const periodo = disponibilidadPeriodo.periodo;
  const modoOperativo = !verHistorico && Boolean(corte?.activo);
  const cajaBase = verHistorico
    ? disponibilidadHistorica.cajaCobrada
    : (modoOperativo
      ? (Number(corte.saldoInicial) || 0) + disponibilidadOperativa.periodo.ingresos - disponibilidadOperativa.periodo.egresos
      : disponibilidadOperativa.cajaCobrada);
  const libre = verHistorico
    ? disponibilidadHistorica.libre
    : (modoOperativo
      ? cajaBase - disponibilidadOperativa.bloqueadoSesiones - disponibilidadOperativa.porPagarActores
      : disponibilidadOperativa.libre);
  const librePositivo = libre >= 0;
  const sinMovimientos = (periodo.movimientos || []).length === 0;
  const resultadoPositivo = periodo.resultado >= 0;
  const pagosActoresPeriodo = periodo.pagosInstructores + periodo.pagosProveedores;
  const valorPeriodo = (valor) => (sinMovimientos ? '—' : formatearMonto(valor, moneda));

  const exportarSesiones = () => {
    const filas = bloqueadasVisibles.map((sesion) => ({
      Fecha: formatearFecha(sesion.fecha || sesion.fecha2),
      Estudiante: sesion.estudiante || '—',
      Curso: nombreCurso(sesion.cursoId),
      Tutor: nombreInstructor(sesion.tutorId),
      'Proveedor/Moto': nombreProveedor(sesion.proveedorId),
      'Monto USD': sesion.monto,
      'Bs al cobrar': pagoVESDe(sesion.reservaId) != null ? pagoVESDe(sesion.reservaId) : '—',
      'Días para liberar': sesion.diasParaLiberar != null ? sesion.diasParaLiberar : '—',
      'Estado/Motivo': estadoTexto(sesion)
    }));
    descargarCSV('sesiones-bloqueadas', filas);
  };

  const exportarComisiones = () => {
    const filas = disponibilidadOperativa.comisiones.map((comision) => ({
      Nombre: comision.nombre || '—',
      Tipo: comision.tipo === 'instructor' ? 'Tutor' : 'Proveedor',
      'Monto USD': comision.monto,
      Reservas: (comision.reservaIds || []).length
    }));
    descargarCSV('por-pagar-actores', filas);
  };

  const exportarMovimientos = () => {
    const filas = (periodo.movimientos || []).map((mov) => ({
      Fecha: mov.fecha || '—',
      Tipo: mov.tipo === 'ingreso' ? 'Ingreso' : 'Egreso',
      Categoría: mov.categoriaLabel || mov.categoria || '—',
      Descripción: mov.descripcionVisible || mov.desc || '—',
      Monto: mov.monto,
      Moneda: mov.moneda || moneda
    }));
    descargarCSV('movimientos-periodo', filas);
  };

  return (
    <div className="space-y-4 tab-transition">
      <div className="rounded-2xl bg-white border border-slate-100 shadow-sm p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-sm font-black text-slate-900">Período</h2>
            <div
              className="mt-2 flex flex-wrap gap-1.5"
              role="group"
              aria-label="Seleccionar período de la disponibilidad"
            >
              {PERIODOS.map((opcion) => {
                const activo = !verHistorico && periodoClave === opcion.clave;
                return (
                  <button
                    key={opcion.clave}
                    type="button"
                    onClick={() => setPeriodoClave(opcion.clave)}
                    disabled={verHistorico}
                    aria-pressed={activo}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                      activo
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {opcion.label}
                  </button>
                );
              })}
            </div>

            {!verHistorico && periodoClave === 'personalizado' && (
              <div className="mt-3 flex flex-wrap gap-2">
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                  Desde
                  <input
                    type="date"
                    value={desdePersonalizado}
                    onChange={(evento) => setDesdePersonalizado(evento.target.value)}
                    aria-label="Fecha desde del período personalizado"
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs text-slate-800 outline-none focus:border-blue-500"
                  />
                </label>
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                  Hasta
                  <input
                    type="date"
                    value={hastaPersonalizado}
                    onChange={(evento) => setHastaPersonalizado(evento.target.value)}
                    aria-label="Fecha hasta del período personalizado"
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs text-slate-800 outline-none focus:border-blue-500"
                  />
                </label>
              </div>
            )}

            <p className="mt-2 text-[11px] text-slate-500">
              {verHistorico ? (
                <>Mostrando <span className="font-bold text-slate-800">Histórico completo</span></>
              ) : (
                <>
                  Mostrando <span className="font-bold text-slate-800">{etiquetaRango(periodoClave, rango)}</span>
                  {periodoClave !== 'personalizado' && rango.desde && rango.hasta
                    ? ` · ${formatearFecha(rango.desde)} – ${formatearFecha(rango.hasta)}`
                    : ''}
                  {rangoEfectivo.desde && rangoEfectivo.desde !== rango.desde
                    ? ` · desde el corte ${formatearFechaCorte(rangoEfectivo.desde)}`
                    : ''}
                </>
              )}
            </p>
          </div>

          <div className="lg:shrink-0 lg:max-w-sm">
            <p className="text-[10px] font-black uppercase tracking-wide text-slate-400">Accesos rápidos</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setModal('ingreso')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <PlusCircle size={14} aria-hidden="true" /> Registrar ingreso
              </button>
              <button
                type="button"
                onClick={() => setModal('egreso')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                <Receipt size={14} aria-hidden="true" /> Registrar gasto
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin/finanzas/comisiones')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:bg-slate-900"
              >
                <Users size={14} aria-hidden="true" /> Pagar comisiones
              </button>
            </div>
            <p className="mt-2 text-[10px] text-slate-500 leading-snug">
              Los pagos a tutores/proveedores y los gastos ya registrados se descuentan de la caja.
              Registra una compra con “Registrar gasto”.
            </p>
          </div>
        </div>
      </div>

      {modoOperativo && (
        <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
          El período filtra solo los totales del período; la caja y el bloqueo van desde el corte hasta hoy.
        </p>
      )}

      <div className="space-y-2">
        <div>
          <h2 className="text-sm font-black text-slate-900">Estado actual (hoy)</h2>
          <p className="text-[11px] text-slate-500">
            {modoOperativo
              ? 'Caja y compromisos vigentes. Incluye solo reservas y movimientos desde el corte.'
              : 'Foto de la caja y los compromisos vigentes.'}
          </p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <FinKpi
            label={modoOperativo ? 'Caja operativa' : 'Caja cobrada'}
            value={formatearMonto(cajaBase, moneda)}
            icon={Wallet}
            tone="blue"
            hint={modoOperativo ? 'Saldo inicial + período' : 'Ingresos menos egresos'}
          />
          <FinKpi
            label="Bloqueado por sesiones"
            value={formatearMonto(disponibilidadOperativa.bloqueadoSesiones, moneda)}
            icon={Lock}
            tone="amber"
            hint={bloqueadoBs.conMonto > 0 ? `≈ ${montoBs(bloqueadoBs.total)} al cobrar` : 'Bs. —'}
          />
          <FinKpi
            label="Por pagar a actores"
            value={formatearMonto(disponibilidadOperativa.porPagarActores, moneda)}
            icon={Users}
            tone="indigo"
            hint={`${disponibilidadOperativa.comisiones.length} actores`}
          />
          <FinKpi
            label="Libre para operar"
            value={formatearMonto(libre, moneda)}
            icon={PiggyBank}
            tone={librePositivo ? 'emerald' : 'rose'}
            hint={librePositivo ? 'Disponible' : 'En déficit'}
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-sm font-black text-slate-900">Del período</h2>
            <p className="text-[11px] text-slate-500">
              {verHistorico
                ? `Histórico completo · ${periodo.movimientos.length} movimientos`
                : `Del período seleccionado · ${etiquetaRango(periodoClave, rango)} · ${periodo.movimientos.length} movimientos`}
            </p>
          </div>
          <button
            type="button"
            onClick={exportarMovimientos}
            disabled={sinMovimientos}
            aria-label="Exportar movimientos del período a CSV"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download size={14} aria-hidden="true" /> Movimientos del período
          </button>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <FinKpi
            label="Ingresos"
            value={valorPeriodo(periodo.ingresos)}
            icon={ArrowDownLeft}
            tone="emerald"
            hint="Cobros del período"
          />
          <FinKpi
            label="Egresos"
            value={valorPeriodo(periodo.egresos)}
            icon={ArrowUpRight}
            tone="rose"
            hint="Pagos y gastos"
          />
          <FinKpi
            label="Pagos a actores"
            value={valorPeriodo(pagosActoresPeriodo)}
            icon={Users}
            tone="indigo"
            hint="Tutores + proveedores"
          />
          <FinKpi
            label="Resultado del período"
            value={valorPeriodo(periodo.resultado)}
            icon={BarChart3}
            tone={sinMovimientos ? 'slate' : (resultadoPositivo ? 'emerald' : 'rose')}
            hint={sinMovimientos ? 'Sin movimientos' : (resultadoPositivo ? 'Positivo' : 'Negativo')}
          />
        </div>
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-800">
          El resultado del período no es dinero libre para gastar: no descuenta bloqueos ni compromisos pendientes.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-slate-100 bg-white p-3">
            <p className="text-[10px] font-black uppercase tracking-wide text-slate-400">Pagos a tutores</p>
            <p className="mt-1 text-sm font-black text-indigo-700 tabular-nums">{valorPeriodo(periodo.pagosInstructores)}</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-white p-3">
            <p className="text-[10px] font-black uppercase tracking-wide text-slate-400">Pagos a proveedores</p>
            <p className="mt-1 text-sm font-black text-indigo-700 tabular-nums">{valorPeriodo(periodo.pagosProveedores)}</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-white p-3">
            <p className="text-[10px] font-black uppercase tracking-wide text-slate-400">Gastos operativos</p>
            <p className="mt-1 text-sm font-black text-rose-700 tabular-nums">{valorPeriodo(periodo.gastos)}</p>
          </div>
        </div>

        {sinMovimientos && (
          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
            No hay movimientos registrados en el período seleccionado.
          </p>
        )}
      </div>

      <FinSection
        title="Bloqueado hoy"
        icon={Lock}
        subtitle="Cobros aprobados de sesiones que aún no se completan. No depende del período seleccionado."
        action={(
          <button
            type="button"
            onClick={exportarSesiones}
            disabled={bloqueadasVisibles.length === 0}
            aria-label="Exportar sesiones bloqueadas a CSV"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download size={14} aria-hidden="true" /> Exportar CSV
          </button>
        )}
      >
        {bloqueadas.length === 0 ? (
          <FinEmpty title="Sin dinero bloqueado" description="No hay sesiones aprobadas en curso que comprometan caja." />
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl bg-slate-100 p-0.5" role="group" aria-label="Filtrar sesiones bloqueadas por vencimiento">
                <button
                  type="button"
                  onClick={() => setFiltroBloqueo('todas')}
                  aria-pressed={filtroBloqueo === 'todas'}
                  className={`rounded-lg px-3 py-1 text-[11px] font-bold ${filtroBloqueo === 'todas' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Todas
                </button>
                <button
                  type="button"
                  onClick={() => setFiltroBloqueo('vencidas')}
                  aria-pressed={filtroBloqueo === 'vencidas'}
                  className={`rounded-lg px-3 py-1 text-[11px] font-bold ${filtroBloqueo === 'vencidas' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Vencidas
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                {bloqueadasVisibles.length} de {bloqueadas.length} sesiones
              </p>
            </div>

            {bloqueadasVisibles.length === 0 ? (
              <FinEmpty title="Sin sesiones vencidas" description="Todas las sesiones bloqueadas tienen fecha de hoy o futura." />
            ) : (
              <div
                className="overflow-x-auto"
                tabIndex={0}
                role="region"
                aria-label="Tabla de sesiones bloqueadas, desplazamiento horizontal en pantallas pequeñas"
              >
                <table className="w-full min-w-[860px] text-left text-xs">
                  <caption className="sr-only">Sesiones aprobadas con dinero bloqueado</caption>
                  <thead>
                    <tr className="text-[10px] font-black uppercase tracking-wide text-slate-400">
                      <th scope="col" className="py-2 pr-3 whitespace-nowrap">Fecha</th>
                      <th scope="col" className="py-2 pr-3">Estudiante</th>
                      <th scope="col" className="py-2 pr-3">Curso</th>
                      <th scope="col" className="py-2 pr-3">Tutor</th>
                      <th scope="col" className="py-2 pr-3 whitespace-nowrap">Proveedor/Moto</th>
                      <th scope="col" className="py-2 pr-3 text-right whitespace-nowrap">Monto USD</th>
                      <th scope="col" className="py-2 pr-3 text-right whitespace-nowrap">Bs al cobrar</th>
                      <th scope="col" className="py-2 pr-3 text-right whitespace-nowrap">Días</th>
                      <th scope="col" className="py-2 pr-3 whitespace-nowrap">Estado</th>
                      <th scope="col" className="py-2 whitespace-nowrap">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bloqueadasVisibles.map((sesion) => {
                      const fecha = sesion.fecha || sesion.fecha2;
                      const bs = pagoVESDe(sesion.reservaId);
                      return (
                        <tr key={sesion.reservaId ?? `${sesion.estudiante}-${fecha}`} className="align-top">
                          <td className="py-2.5 pr-3 text-slate-700 whitespace-nowrap">
                            {formatearFecha(fecha)}
                            {sesion.fecha2 && sesion.fecha2 !== sesion.fecha && (
                              <span className="block text-[10px] text-slate-400">+ {formatearFecha(sesion.fecha2)}</span>
                            )}
                          </td>
                          <td className="py-2.5 pr-3 font-bold text-slate-800">{sesion.estudiante || '—'}</td>
                          <td className="py-2.5 pr-3 text-slate-600">{nombreCurso(sesion.cursoId)}</td>
                          <td className="py-2.5 pr-3 text-slate-600">{nombreInstructor(sesion.tutorId)}</td>
                          <td className="py-2.5 pr-3 text-slate-600">{nombreProveedor(sesion.proveedorId)}</td>
                          <td className="py-2.5 pr-3 text-right font-black text-slate-900 tabular-nums whitespace-nowrap">
                            {formatearMonto(sesion.monto, moneda)}
                          </td>
                          <td className="py-2.5 pr-3 text-right text-slate-700 tabular-nums whitespace-nowrap">
                            {bs != null ? montoBs(bs) : '—'}
                          </td>
                          <td className="py-2.5 pr-3 text-right text-slate-600 tabular-nums whitespace-nowrap">
                            {sesion.diasParaLiberar != null ? `${sesion.diasParaLiberar} d` : '—'}
                          </td>
                          <td className="py-2.5 pr-3 whitespace-nowrap">
                            <FinBadge tone="amber">{estadoTexto(sesion)}</FinBadge>
                          </td>
                          <td className="py-2.5 whitespace-nowrap">
                            {sesion.reservaId != null && sesion.reservaId !== '' ? (
                              <Link
                                to={`/admin/reserva/${sesion.reservaId}`}
                                aria-label={`Ver reserva ${sesion.reservaId}`}
                                className="font-bold text-blue-600 hover:underline"
                              >
                                Ver reserva
                              </Link>
                            ) : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </FinSection>

      <div className="grid md:grid-cols-2 gap-4">
        <FinSection
          title="Por pagar a actores"
          icon={Users}
          subtitle="Comisiones pendientes de tutores y proveedores."
          action={(
            <button
              type="button"
              onClick={exportarComisiones}
              disabled={disponibilidadOperativa.comisiones.length === 0}
              aria-label="Exportar comisiones pendientes a CSV"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Download size={14} aria-hidden="true" /> CSV
            </button>
          )}
        >
          {disponibilidadOperativa.comisiones.length === 0 ? (
            <FinEmpty title="Nada por pagar" description="No hay comisiones pendientes de tutores ni proveedores." />
          ) : (
            <div className="divide-y divide-slate-100">
              {disponibilidadOperativa.comisiones.map((comision) => (
                <div key={`${comision.tipo}-${comision.staffId}`} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <FinBadge tone={comision.tipo === 'instructor' ? 'blue' : 'indigo'}>
                        {comision.tipo === 'instructor' ? 'Tutor' : 'Proveedor'}
                      </FinBadge>
                      <p className="text-xs font-bold text-slate-800 truncate">{comision.nombre || '—'}</p>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5">{(comision.reservaIds || []).length} reservas</p>
                  </div>
                  <p className="text-xs font-black text-amber-700 tabular-nums shrink-0">
                    {formatearMonto(comision.monto, moneda)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </FinSection>

        <FinSection title="Alertas" icon={AlertTriangle} subtitle="Situaciones que requieren revisión del Operador.">
          {disponibilidadOperativa.alertas.length === 0 ? (
            <p className="text-xs text-emerald-700 font-bold py-4 text-center">Sin alertas: la caja está en orden.</p>
          ) : (
            <div className="space-y-2">
              {disponibilidadOperativa.alertas.map((alerta, indice) => (
                <div
                  key={`${alerta.tipo}-${alerta.reservaId || indice}`}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-2.5"
                >
                  <div className="flex items-start gap-2">
                    <FinBadge tone={TONO_SEVERIDAD[alerta.severidad] || 'slate'}>
                      {ETIQUETA_SEVERIDAD[alerta.severidad] || 'Info'}
                    </FinBadge>
                    <p className="flex-1 text-xs text-slate-700 leading-snug">{alerta.mensaje}</p>
                  </div>
                  {alerta.reservaId && (
                    <Link
                      to={`/admin/reserva/${alerta.reservaId}`}
                      className="mt-1 inline-block text-[11px] font-bold text-blue-600 hover:underline"
                    >
                      Ver reserva →
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </FinSection>
      </div>

      <FinanceMovementModal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        onSave={saveMovimiento}
        initialTipo={modal || 'ingreso'}
        initialCategoria={modal === 'egreso' ? 'gasto_operativo' : 'ingreso_extra'}
        config={config}
      />
    </div>
  );
};

export default FinanceDisponibilidad;
