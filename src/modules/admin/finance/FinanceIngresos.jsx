// @build: 2026-12-04 | id: FINANCE-INGRESOS | desc: Ingresos del mes por reservas aprobadas, extras y conciliación con caja
import { useContext, useMemo, useState } from 'react';
import { ArrowDownLeft, BookOpen, PlusCircle } from 'lucide-react';
import { AppContext } from '../../../context/AppContextValue';
import { Button } from '../../../components/UI';
import { formatearMonto } from '../../shared/utils/currency';
import { obtenerFechaVenezuela } from '../../shared/utils/zonahoraria';
import { FinBadge, FinEmpty, FinKpi, FinSection, FinanceMovementRow } from './components/FinanceUI';
import FinanceMovementModal from './components/FinanceMovementModal';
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

const FinanceIngresos = () => {
  const { movimientos, saveMovimiento, config } = useContext(AppContext);
  const { corte, verHistorico } = useFinanceCorte();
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

  return (
    <div className="space-y-4 tab-transition">
      <p className="text-[11px] font-bold text-slate-500">
        {verHistorico
          ? 'Histórico completo'
          : (corte.activo ? `Operativo desde ${formatearFechaCorte(corte.fecha)}` : 'Sin corte activo')}
      </p>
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
    </div>
  );
};

export default FinanceIngresos;
