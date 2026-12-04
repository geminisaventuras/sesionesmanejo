// @build: 2026-12-04 | id: T-205-F18-UI | desc: Resumen fiscal con estado RNE/RIF, alertas 90/60/30 y próximas obligaciones
import { useMemo } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { Spinner } from '../../../components/UI';
import { obtenerFechaVenezuela } from '../../shared/utils/zonahoraria';
import {
  alertasRne,
  construirPendientesFiscales,
  estadoObligacion,
  estadoRif,
  estadoRne,
  formatearFechaCorta,
  NOTAS_FISCALES,
  plazoInscripcionRif,
  proximasObligaciones,
} from './fiscalHelpers';
import {
  EstadoBadge,
  FiscalCard,
  FiscalEmpty,
  FiscalError,
  FiscalSection,
} from './components/FiscalUI';
import {
  AlertTriangle, CalendarClock, CheckCircle2, Circle, ClipboardList, FileSearch,
  Info, Landmark, ListChecks, Plus, ReceiptText, Table2,
} from 'lucide-react';

const Kpi = ({ label, value, hint, tone = 'cyan' }) => {
  const tones = {
    cyan: 'from-cyan-700 to-teal-800',
    slate: 'from-slate-700 to-slate-900',
    amber: 'from-amber-500 to-orange-600',
    rose: 'from-rose-600 to-rose-800',
  };
  return (
    <div className={`min-w-0 overflow-hidden rounded-2xl bg-gradient-to-br ${tones[tone] || tones.cyan} p-3.5 text-white shadow-md`}>
      <p className="truncate text-[10px] font-black uppercase tracking-widest text-white/75">{label}</p>
      <p className="mt-1.5 break-words text-lg font-black leading-tight tabular-nums sm:text-xl">{value}</p>
      {hint && <p className="mt-0.5 truncate text-[10px] text-white/70">{hint}</p>}
    </div>
  );
};

const FiscalResumen = () => {
  const { perfil, tasas = [], obligaciones = [], cargando, error, recargar } = useOutletContext();
  const navigate = useNavigate();
  const hoy = obtenerFechaVenezuela();

  const resumen = useMemo(() => {
    const rne = perfil?.identificadores?.rne || {};
    const rif = perfil?.identificadores?.rif || {};
    const pendientes = obligaciones.filter((o) => estadoObligacion(o, hoy) !== 'presentada');
    const vencidas = pendientes.filter((o) => estadoObligacion(o, hoy) === 'vencida');
    return {
      rne,
      rif,
      estadoRne: estadoRne(rne, hoy),
      estadoRif: estadoRif(rif),
      plazoRif: plazoInscripcionRif(rif, hoy),
      alertas: alertasRne(rne, hoy),
      pendientes,
      vencidas,
      proximas: proximasObligaciones(obligaciones, hoy, 3),
      tasasVigentes: tasas.filter((t) => t.vigente).length,
      pendientesFiscales: construirPendientesFiscales(perfil),
    };
  }, [perfil, tasas, obligaciones, hoy]);

  if (cargando) {
    return (
      <FiscalCard className="flex min-h-[280px] items-center justify-center p-6">
        <Spinner message="Cargando resumen fiscal..." />
      </FiscalCard>
    );
  }

  if (error) {
    return (
      <FiscalCard className="p-4">
        <FiscalError>{error}</FiscalError>
        <button
          type="button"
          onClick={recargar}
          className="mt-3 inline-flex min-h-10 items-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-black"
        >
          Reintentar
        </button>
      </FiscalCard>
    );
  }

  if (!perfil) {
    return (
      <FiscalCard>
        <FiscalEmpty
          title="Perfil fiscal sin configurar"
          description="Completa el RNE y el RIF para activar el resumen y las alertas."
        />
        <div className="flex justify-center pb-5">
          <button
            type="button"
            onClick={() => navigate('/admin/fiscal/perfil')}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-cyan-700 px-4 py-2 text-sm font-bold text-white hover:bg-cyan-800"
          >
            <Plus size={16} aria-hidden="true" />
            Completar perfil
          </button>
        </div>
      </FiscalCard>
    );
  }

  const {
    rne, rif, estadoRne: rneEstado, estadoRif: rifEstado, plazoRif, alertas,
    pendientes, vencidas, proximas, tasasVigentes, pendientesFiscales,
  } = resumen;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
        <Kpi
          label="RNE"
          value={<span className="block truncate">{rne.numero || 'Sin número'}</span>}
          hint={`Vence ${formatearFechaCorta(rne.vencimiento)}`}
          tone={rneEstado.clave === 'vencido' ? 'rose' : rneEstado.clave === 'por_vencer' ? 'amber' : 'cyan'}
        />
        <Kpi
          label="RIF"
          value={rifEstado.etiqueta}
          hint={rif.numero ? rif.numero : 'Planilla en trámite · 30 días hábiles'}
          tone={rifEstado.clave === 'pendiente_validacion' ? 'amber' : rifEstado.clave === 'baja' ? 'rose' : 'cyan'}
        />
        <Kpi
          label="Obligaciones"
          value={pendientes.length}
          hint={vencidas.length ? `${vencidas.length} vencida(s)` : 'Sin vencidas'}
          tone={vencidas.length ? 'rose' : 'slate'}
        />
        <Kpi label="Tasas vigentes" value={tasasVigentes} hint="Historial versionado" tone="slate" />
      </div>

      <FiscalSection title="Alertas fiscales" icon={AlertTriangle} subtitle="RNE a 90, 60 y 30 días; RIF con plazo de inscripción de 30 días hábiles.">
        <div className="flex flex-wrap gap-2">
          {alertas.map((alerta) => {
            const activa = alerta.vencido || alerta.activa;
            return (
              <span
                key={alerta.umbral}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-wide ${
                  alerta.vencido
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : activa
                      ? 'border-amber-200 bg-amber-50 text-amber-800'
                      : 'border-slate-200 bg-slate-50 text-slate-500'
                }`}
              >
                {alerta.umbral} días
                <span className="font-bold normal-case tracking-normal">
                  {alerta.dias === null ? 'sin fecha' : alerta.dias < 0 ? 'vencido' : `${alerta.dias} d`}
                </span>
              </span>
            );
          })}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <span className="min-w-0 truncate text-xs font-bold text-slate-700">Estado del RNE</span>
            <EstadoBadge estado={rneEstado.clave} etiqueta={rneEstado.etiqueta} />
          </div>
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <span className="min-w-0 truncate text-xs font-bold text-slate-700">Estado del RIF</span>
            <EstadoBadge estado={rifEstado.clave} etiqueta={rifEstado.etiqueta} />
          </div>
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <span className="min-w-0">
              <span className="block truncate text-xs font-bold text-slate-700">Plazo de inscripción RIF</span>
              <span className="block truncate text-[10px] text-slate-500">
                {plazoRif.vence ? `Vence ${formatearFechaCorta(plazoRif.vence)}` : 'Sin fecha de solicitud'}
              </span>
            </span>
            <EstadoBadge estado={plazoRif.clave} etiqueta={plazoRif.etiqueta} />
          </div>
        </div>
        {rneEstado.clave === 'sin_datos' ? (
          <p className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold text-slate-600">
            Sin fecha de vencimiento del RNE. Completa el perfil para activar las alertas.
          </p>
        ) : rneEstado.clave !== 'vigente' ? (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-900">
            {rneEstado.clave === 'vencido'
              ? 'El RNE está vencido. Revisa la renovación con tu asesor antes de operar.'
              : `El RNE vence el ${formatearFechaCorta(rne.vencimiento)}. Prepara la renovación.`}
          </p>
        ) : null}
        {plazoRif.clave !== 'en_plazo' && (
          <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-900">
            Plazo de inscripción RIF (30 días hábiles):{' '}
            {plazoRif.vence ? `vence el ${formatearFechaCorta(plazoRif.vence)}` : 'carga la fecha de solicitud en el perfil'}.
            {' '}El RIF es permanente; no se hereda a una C.A. sin constancia.
          </p>
        )}
      </FiscalSection>

      <FiscalSection
        title="Próximas obligaciones"
        icon={ClipboardList}
        subtitle="Solo lo pendiente o vencido; lo presentado no se borra."
        action={
          <button
            type="button"
            onClick={() => navigate('/admin/fiscal/calendario')}
            className="inline-flex min-h-9 items-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
          >
            Ver calendario
          </button>
        }
      >
        {proximas.length === 0 ? (
          <FiscalEmpty title="Sin obligaciones próximas" description="Agrega una obligación en el calendario fiscal." />
        ) : (
          <ul className="space-y-2">
            {proximas.map((obligacion) => {
              const estado = estadoObligacion(obligacion, hoy);
              return (
                <li
                  key={obligacion.id}
                  className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black text-slate-800">{obligacion.tipo}</p>
                    <p className="truncate text-[10px] text-slate-500">
                      {obligacion.periodo} · vence {formatearFechaCorta(obligacion.vencimiento)}
                    </p>
                  </div>
                  <EstadoBadge estado={estado} etiqueta={estado} />
                </li>
              );
            })}
          </ul>
        )}
      </FiscalSection>

      <FiscalSection
        title="Pendientes fiscales"
        icon={ListChecks}
        subtitle={`${pendientesFiscales.filter((item) => !item.hecho).length} de ${pendientesFiscales.length} sin resolver. Las decisiones legales no se inventan.`}
      >
        <ul className="grid gap-2 sm:grid-cols-2">
          {pendientesFiscales.map((item) => (
            <li
              key={item.id}
              className={`flex min-w-0 items-start gap-2 rounded-xl border px-3 py-2 ${
                item.hecho ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'
              }`}
            >
              <span className={`mt-0.5 shrink-0 ${item.hecho ? 'text-emerald-600' : 'text-amber-600'}`}>
                {item.hecho ? <CheckCircle2 size={15} aria-hidden="true" /> : <Circle size={15} aria-hidden="true" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="break-words text-xs font-black text-slate-800">{item.titulo}</p>
                <p className="mt-0.5 break-words text-[10px] text-slate-500">{item.detalle}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${
                item.hecho ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
              }`}>
                {item.hecho ? 'Listo' : 'Pendiente'}
              </span>
            </li>
          ))}
        </ul>
      </FiscalSection>

      <FiscalSection
        title="Notas fiscales"
        icon={Info}
        subtitle="Decisiones provisionales de YVAN; son referencia, no cálculo ni declaración."
      >
        <ul className="space-y-2">
          {NOTAS_FISCALES.map((nota) => (
            <li key={nota} className="flex min-w-0 items-start gap-2 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2">
              <span className="mt-0.5 shrink-0 text-cyan-700" aria-hidden="true">•</span>
              <p className="min-w-0 break-words text-[11px] font-bold leading-relaxed text-slate-700">{nota}</p>
            </li>
          ))}
        </ul>
      </FiscalSection>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {[
          { label: 'Perfil fiscal', icon: Landmark, ruta: '/admin/fiscal/perfil' },
          { label: 'Tasas', icon: CalendarClock, ruta: '/admin/fiscal/tasas' },
          { label: 'Facturación', icon: ReceiptText, ruta: '/admin/fiscal/facturacion' },
          { label: 'Parafiscales', icon: Table2, ruta: '/admin/fiscal/parafiscales' },
          { label: 'Auditoría', icon: FileSearch, ruta: '/admin/fiscal/auditoria' },
        ].map(({ label, icon: Icon, ruta }) => (
          <button
            key={ruta}
            type="button"
            onClick={() => navigate(ruta)}
            className="flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-bold text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
          >
            <Icon size={16} className="shrink-0 text-cyan-700" aria-hidden="true" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default FiscalResumen;
