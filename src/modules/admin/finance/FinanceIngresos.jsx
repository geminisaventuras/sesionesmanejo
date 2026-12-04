// @build: 2026-12-04 | id: FINANCE-INGRESOS | desc: Ingresos y egresos en una sola vista con switch, conciliación y registro
import { useContext, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, BookOpen, PlusCircle, Receipt } from 'lucide-react';
import { AppContext } from '../../../context/AppContextValue';
import { Button } from '../../../components/UI';
import { formatearMonto } from '../../shared/utils/currency';
import { obtenerFechaVenezuela } from '../../shared/utils/zonahoraria';
import { FinBadge, FinEmpty, FinKpi, FinSection, FinanceMovementRow } from './components/FinanceUI';
import FinanceMovementModal from './components/FinanceMovementModal';
import { categoriasPorTipo } from './financeConstants';
import {
  aplicarCorte,
  calcularConciliacionIngresos,
  esFechaDelMesActual,
  filtrarMovimientos,
  inferirCategoriaMovimiento
} from './financeUtils';
import { formatearFechaCorte, useFinanceCorte } from './useFinanceCorte';
import { useIngresosPorCompra } from '../hooks/useIngresosPorCompra';
import { esHijaDePack, montoIngresoUSD } from '../utils/resumenAdmin';

const SwitchVista = ({ vista, onChange }) => {
  const base = 'flex-1 rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors sm:flex-none';
  return (
    <div className="inline-flex w-full shrink-0 rounded-xl bg-slate-100 p-0.5 sm:w-auto" role="group" aria-label="Tipo de movimiento">
      <button
        type="button"
        onClick={() => onChange('ingresos')}
        aria-pressed={vista === 'ingresos'}
        className={`${base} ${vista === 'ingresos' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
      >
        Ingresos
      </button>
      <button
        type="button"
        onClick={() => onChange('egresos')}
        aria-pressed={vista === 'egresos'}
        className={`${base} ${vista === 'egresos' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
      >
        Egresos
      </button>
    </div>
  );
};

const PanelEgresos = ({ movimientos, config, saveMovimiento, corte, verHistorico, moneda }) => {
  const [categoria, setCategoria] = useState('todas');
  const [modal, setModal] = useState(false);

  const lista = useMemo(() => {
    const egresos = filtrarMovimientos(movimientos, {
      tipo: 'egreso',
      desde: verHistorico ? '' : (corte.fecha || '')
    });
    return categoria === 'todas' ? egresos : egresos.filter((m) => m.categoria === categoria);
  }, [movimientos, categoria, verHistorico, corte]);

  const total = lista.reduce((a, m) => a + m.monto, 0);

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <FinKpi
          label="Egresos del período"
          value={formatearMonto(total, moneda)}
          icon={ArrowUpRight}
          tone="rose"
          hint={`${lista.length} movimientos`}
        />
        <FinKpi
          label="Promedio"
          value={formatearMonto(lista.length ? total / lista.length : 0, moneda)}
          icon={Receipt}
          tone="slate"
          hint="Por movimiento"
        />
      </div>

      <FinSection
        title="Egresos"
        icon={ArrowUpRight}
        subtitle="Comisiones, gastos, impuestos, ajustes y devoluciones."
        action={<Button type="button" variant="danger" className="!w-auto !py-2 !px-3 !text-xs" onClick={() => setModal(true)}><PlusCircle size={14} /> Registrar egreso</Button>}
      >
        <select
          value={categoria}
          onChange={(e) => setCategoria(e.target.value)}
          className="w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold mb-3"
        >
          <option value="todas">Todas las categorías</option>
          {categoriasPorTipo('egreso').map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>

        {lista.length === 0
          ? <FinEmpty title="Sin egresos" description="Registrá el primer egreso del período." />
          : lista.map((mov) => <FinanceMovementRow key={mov.id} mov={mov} moneda={mov.moneda || moneda} />)}
      </FinSection>

      <FinanceMovementModal
        open={modal}
        onClose={() => setModal(false)}
        onSave={saveMovimiento}
        initialTipo="egreso"
        initialCategoria="gasto_operativo"
        config={config}
      />
    </>
  );
};

const FinanceIngresos = () => {
  const { movimientos, saveMovimiento, config } = useContext(AppContext);
  const { corte, verHistorico } = useFinanceCorte();
  const [searchParams, setSearchParams] = useSearchParams();
  const vista = searchParams.get('tipo') === 'egresos' ? 'egresos' : 'ingresos';
  const {
    reservas: reservasCompras,
    packs: packsCompras,
    cargando: cargandoCompras,
    error: errorCompras
  } = useIngresosPorCompra();
  const moneda = config?.monedaPagoStaff || 'USD';
  const [tab, setTab] = useState('reservas');
  const [modal, setModal] = useState(false);

  const reservasComprasCorte = useMemo(
    () => (verHistorico ? reservasCompras : aplicarCorte(reservasCompras, corte, { campo: 'fechaCompra' })),
    [reservasCompras, verHistorico, corte]
  );
  const packsComprasCorte = useMemo(
    () => (verHistorico ? packsCompras : aplicarCorte(packsCompras, corte, { campo: 'fechaCompra' })),
    [packsCompras, verHistorico, corte]
  );
  const movimientosVisibles = useMemo(
    () => (verHistorico ? movimientos : aplicarCorte(movimientos, corte, { campo: 'fecha' })),
    [movimientos, verHistorico, corte]
  );

  const conciliacion = useMemo(
    () => calcularConciliacionIngresos({
      reservas: reservasComprasCorte,
      packs: packsComprasCorte,
      movimientos: movimientosVisibles
    }),
    [reservasComprasCorte, packsComprasCorte, movimientosVisibles]
  );

  const aprobadasMes = useMemo(() => {
    const fechaMs = (doc) => {
      const valor = doc?.createdAt ?? doc?.fechaCompra;
      if (typeof valor?.toMillis === 'function') return valor.toMillis();
      if (typeof valor?.toDate === 'function') return valor.toDate().getTime();
      const ms = Date.parse(String(valor || ''));
      return Number.isFinite(ms) ? ms : 0;
    };
    const individuales = (reservasComprasCorte || [])
      .filter((r) => r.estadoPago === 'Aprobado' && r.estadoCurso !== 'Cancelado' && !esHijaDePack(r))
      .map((r) => ({ ...r, _tipo: 'reserva' }));
    const maestras = (packsComprasCorte || [])
      .filter((p) => p.estadoPago === 'Aprobado' && p.estadoCurso !== 'Cancelado')
      .map((p) => ({ ...p, _tipo: 'pack' }));
    return [...individuales, ...maestras].sort((a, b) => fechaMs(b) - fechaMs(a));
  }, [reservasComprasCorte, packsComprasCorte]);

  const extras = useMemo(
    () => filtrarMovimientos(movimientosVisibles, { tipo: 'ingreso' })
      .filter((m) => inferirCategoriaMovimiento(m) !== 'ingreso_reserva')
      .filter((m) => esFechaDelMesActual(m.fecha ?? m.createdAt)),
    [movimientosVisibles]
  );

  const fechaCompraVisible = (doc) => {
    const valor = doc?.createdAt ?? doc?.fechaCompra;
    if (typeof valor?.toDate === 'function') return obtenerFechaVenezuela(valor.toDate());
    if (typeof valor === 'string') return valor.slice(0, 10);
    return '—';
  };

  const cambiarVista = (nueva) => {
    setSearchParams(nueva === 'egresos' ? { tipo: 'egresos' } : {}, { replace: true });
  };

  return (
    <div className="space-y-4 tab-transition">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] font-bold text-slate-500">
          {verHistorico
            ? 'Histórico completo'
            : (corte.activo ? `Operativo desde ${formatearFechaCorte(corte.fecha)}` : 'Sin corte activo')}
        </p>
        <SwitchVista vista={vista} onChange={cambiarVista} />
      </div>

      {vista === 'egresos' ? (
        <PanelEgresos
          movimientos={movimientos}
          config={config}
          saveMovimiento={saveMovimiento}
          corte={corte}
          verHistorico={verHistorico}
          moneda={moneda}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <FinKpi
              label="Ingresos por reservas"
              value={cargandoCompras || errorCompras ? '—' : formatearMonto(conciliacion.ingresosAprobados, moneda)}
              icon={BookOpen}
              tone="emerald"
              hint={`${aprobadasMes.length} reservas aprobadas`}
            />
            <FinKpi
              label="Ingresos extra"
              value={cargandoCompras || errorCompras ? '—' : formatearMonto(conciliacion.extras, moneda)}
              icon={PlusCircle}
              tone="indigo"
              hint={`${extras.length} movimientos`}
            />
            <FinKpi
              label="Total del mes"
              value={cargandoCompras || errorCompras ? '—' : formatearMonto(conciliacion.ingresosEconomicos, moneda)}
              icon={ArrowDownLeft}
              tone="blue"
              hint="Reservas aprobadas + extras"
            />
          </div>

          <p className={`rounded-xl border p-2.5 text-[11px] font-bold ${conciliacion.diferencia === 0
            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
            : 'border-amber-200 bg-amber-50 text-amber-800'}`}
          >
            Caja cobrada del mes: {formatearMonto(conciliacion.cajaTotal, moneda)}
            {conciliacion.diferencia === 0
              ? ' · Conciliado con las reservas aprobadas.'
              : ` · Diferencia por conciliar: ${formatearMonto(conciliacion.diferencia, moneda)}.`}
          </p>

          <FinSection
            title="Ingresos"
            icon={ArrowDownLeft}
            subtitle="Reservas aprobadas y conceptos adicionales del mes."
            action={<Button type="button" variant="success" className="!w-auto !py-2 !px-3 !text-xs" onClick={() => setModal(true)}><PlusCircle size={14} /> Ingreso extra</Button>}
          >
            <div className="flex gap-2 mb-3">
              <button type="button" onClick={() => setTab('reservas')} className={`px-3 py-1.5 rounded-full text-xs font-bold ${tab === 'reservas' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}>Reservas</button>
              <button type="button" onClick={() => setTab('extras')} className={`px-3 py-1.5 rounded-full text-xs font-bold ${tab === 'extras' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}>Extra ({extras.length})</button>
            </div>

            {tab === 'reservas' ? (
              cargandoCompras ? <FinEmpty title="Cargando ingresos del mes" /> : errorCompras ? <FinEmpty title="No se pudieron cargar los ingresos" /> : (
                aprobadasMes.length === 0 ? <FinEmpty title="Sin reservas aprobadas este mes" /> : (
                  <div className="divide-y divide-slate-100">
                    {aprobadasMes.slice(0, 12).map((r) => (
                      <div key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">
                            {r._tipo === 'pack'
                              ? (r.nombre || 'Pack')
                              : (`${r.nombre || ''} ${r.apellido || ''}`.trim() || 'Reserva')}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Compra {fechaCompraVisible(r)}{r.fecha ? ` · Sesión ${r.fecha}` : ''}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-black text-emerald-600 tabular-nums">{formatearMonto(montoIngresoUSD(r), moneda)}</p>
                          <FinBadge tone={r._tipo === 'pack' ? 'indigo' : 'emerald'}>{r._tipo === 'pack' ? 'Pack' : 'Aprobado'}</FinBadge>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )
            ) : (
              extras.length === 0 ? <FinEmpty title="Sin ingresos extra del mes" /> : extras.map((m) => <FinanceMovementRow key={m.id} mov={m} moneda={m.moneda || moneda} />)
            )}
          </FinSection>

          <FinanceMovementModal
            open={modal}
            onClose={() => setModal(false)}
            onSave={saveMovimiento}
            initialTipo="ingreso"
            initialCategoria="ingreso_extra"
            config={config}
          />
        </>
      )}
    </div>
  );
};

export default FinanceIngresos;
