// @build: 2026-12-04 | id: T-205-F18-UI | desc: Calendario fiscal con alta y cambio de estado de obligaciones (sin borrado)
import { useContext, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AppContext } from '../../../context/AppContextValue';
import { Spinner } from '../../../components/UI';
import { useToast } from '../../shared/components/ToastProvider';
import { obtenerFechaVenezuela } from '../../shared/utils/zonahoraria';
import {
  actualizarEstadoObligacion,
  crearObligacionFiscal,
  mensajeErrorFiscal,
} from './FiscalService';
import {
  csvObligaciones,
  descargarCsv,
  estadoObligacion,
  formatearFechaCorta,
  ordenarObligaciones,
  validarObligacion,
} from './fiscalHelpers';
import { CsvButton, EstadoBadge, FieldError, FiscalEmpty, FiscalError, FiscalSection } from './components/FiscalUI';
import { CalendarPlus, CheckCircle2, AlertTriangle } from 'lucide-react';

const inputClase = (invalido) =>
  `w-full rounded-xl border-2 bg-gray-50 px-3 py-2.5 text-sm outline-none transition-colors focus:border-cyan-600 ${
    invalido ? 'border-rose-300' : 'border-gray-200'
  }`;

const Campo = ({ id, label, helper, error, children }) => (
  <div className="mb-3 min-w-0 text-left">
    <label htmlFor={id} className="mb-1 block text-sm font-bold text-slate-700">{label}</label>
    {children}
    {helper && !error && <p className="mt-1 text-[11px] text-slate-500">{helper}</p>}
    <FieldError id={`${id}-error`}>{error}</FieldError>
  </div>
);

const FILTROS = [
  { id: 'todas', label: 'Todas' },
  { id: 'pendiente', label: 'Pendientes' },
  { id: 'vencida', label: 'Vencidas' },
  { id: 'presentada', label: 'Presentadas' },
];

const FiscalCalendario = () => {
  const { obligaciones = [], cargando, error: errorCarga, recargar, rol } = useOutletContext();
  const { user, fbUser } = useContext(AppContext);
  const { showToast } = useToast();
  const uid = fbUser?.uid || user?.uid;
  const hoy = obtenerFechaVenezuela();

  const [form, setForm] = useState({ tipo: '', periodo: '', vencimiento: '', notas: '' });
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [accionId, setAccionId] = useState(null);
  const [errorGuardado, setErrorGuardado] = useState(null);
  const [filtro, setFiltro] = useState('todas');

  const lista = useMemo(() => ordenarObligaciones(obligaciones), [obligaciones]);
  const visibles = useMemo(() => (
    filtro === 'todas' ? lista : lista.filter((o) => estadoObligacion(o, hoy) === filtro)
  ), [lista, filtro, hoy]);

  const set = (campo, valor) => setForm((prev) => ({ ...prev, [campo]: valor }));

  const crear = async () => {
    const revision = validarObligacion(form);
    setErrores(revision.errores);
    setErrorGuardado(null);
    if (!revision.ok) {
      showToast('Revisa los campos marcados.', 'error');
      return;
    }
    setGuardando(true);
    try {
      await crearObligacionFiscal(form, { uid, rol });
      showToast('Obligación agregada al calendario.', 'success');
      setForm({ tipo: '', periodo: '', vencimiento: '', notas: '' });
      await recargar();
    } catch (err) {
      setErrorGuardado(mensajeErrorFiscal(err));
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (obligacion, nuevoEstado) => {
    setAccionId(obligacion.id);
    setErrorGuardado(null);
    try {
      await actualizarEstadoObligacion(obligacion, nuevoEstado, { uid, rol });
      showToast(nuevoEstado === 'presentada' ? 'Obligación marcada como presentada.' : 'Obligación marcada como vencida.', 'success');
      await recargar();
    } catch (err) {
      setErrorGuardado(mensajeErrorFiscal(err));
    } finally {
      setAccionId(null);
    }
  };

  const exportar = () => {
    if (descargarCsv('fiscal-obligaciones.csv', csvObligaciones(lista, hoy))) {
      showToast('CSV de obligaciones descargado.', 'success');
    }
  };

  return (
    <div className="space-y-4">
      <FiscalSection
        title="Agregar obligación"
        icon={CalendarPlus}
        subtitle="Se crea como pendiente. No se borra: cambia de estado."
        action={<CsvButton onClick={exportar} label="CSV" />}
      >
        {errorGuardado && <div className="mb-3"><FiscalError>{errorGuardado}</FiscalError></div>}
        <div className="grid gap-x-3 sm:grid-cols-2">
          <Campo id="obligacion-tipo" label="Tipo" helper="IVA, ISLR, IGTF, parafiscal, RNE, RIF u otro." error={errores.tipo}>
            <input
              id="obligacion-tipo"
              className={inputClase(errores.tipo)}
              value={form.tipo}
              onChange={(e) => set('tipo', e.target.value)}
              list="tipos-obligacion"
              aria-invalid={Boolean(errores.tipo)}
              aria-describedby={errores.tipo ? 'obligacion-tipo-error' : undefined}
            />
            <datalist id="tipos-obligacion">
              <option value="IVA" />
              <option value="ISLR" />
              <option value="IGTF" />
              <option value="Parafiscal" />
              <option value="RNE" />
              <option value="RIF" />
            </datalist>
          </Campo>
          <Campo id="obligacion-periodo" label="Período" helper="Ej. 2026-12 o 2026." error={errores.periodo}>
            <input
              id="obligacion-periodo"
              className={inputClase(errores.periodo)}
              value={form.periodo}
              onChange={(e) => set('periodo', e.target.value)}
              aria-invalid={Boolean(errores.periodo)}
              aria-describedby={errores.periodo ? 'obligacion-periodo-error' : undefined}
            />
          </Campo>
          <Campo id="obligacion-vencimiento" label="Vencimiento" error={errores.vencimiento}>
            <input
              id="obligacion-vencimiento"
              type="date"
              className={inputClase(errores.vencimiento)}
              value={form.vencimiento}
              onChange={(e) => set('vencimiento', e.target.value)}
              aria-invalid={Boolean(errores.vencimiento)}
              aria-describedby={errores.vencimiento ? 'obligacion-vencimiento-error' : undefined}
            />
          </Campo>
          <Campo id="obligacion-notas" label="Nota (opcional)" error={errores.notas}>
            <input
              id="obligacion-notas"
              className={inputClase(errores.notas)}
              value={form.notas}
              onChange={(e) => set('notas', e.target.value)}
              aria-invalid={Boolean(errores.notas)}
              aria-describedby={errores.notas ? 'obligacion-notas-error' : undefined}
            />
          </Campo>
        </div>
        <button
          type="button"
          onClick={crear}
          disabled={guardando}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-cyan-700 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-cyan-800 disabled:opacity-60"
        >
          <CalendarPlus size={16} aria-hidden="true" />
          {guardando ? 'Guardando...' : 'Agregar obligación'}
        </button>
      </FiscalSection>

      <FiscalSection title="Calendario" subtitle="Pendiente → presentada/vencida; vencida → presentada. Sin borrado.">
        <div className="mb-3 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Filtrar obligaciones por estado">
          {FILTROS.map((opcion) => (
            <button
              key={opcion.id}
              type="button"
              onClick={() => setFiltro(opcion.id)}
              aria-pressed={filtro === opcion.id}
              className={`min-h-8 shrink-0 rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wide transition-colors ${
                filtro === opcion.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {opcion.label}
            </button>
          ))}
        </div>

        {cargando ? (
          <div className="flex min-h-[160px] items-center justify-center"><Spinner message="Cargando obligaciones..." /></div>
        ) : errorCarga ? (
          <FiscalError>{errorCarga}</FiscalError>
        ) : visibles.length === 0 ? (
          <FiscalEmpty title="Sin obligaciones" description="Agrega la primera obligación con su período y vencimiento." />
        ) : (
          <ul className="space-y-2">
            {visibles.map((obligacion) => {
              const estado = estadoObligacion(obligacion, hoy);
              const ocupada = accionId === obligacion.id;
              return (
                <li key={obligacion.id} className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                  <div className="flex min-w-0 items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-black text-slate-900">{obligacion.tipo}</p>
                      <p className="truncate text-[10px] text-slate-500">
                        {obligacion.periodo} · vence {formatearFechaCorta(obligacion.vencimiento)}
                      </p>
                      {obligacion.comprobante && <p className="mt-1 break-words text-[10px] text-slate-500">Comprobante: {obligacion.comprobante}</p>}
                      {obligacion.notas && <p className="mt-1 break-words text-[10px] text-slate-500">{obligacion.notas}</p>}
                    </div>
                    <EstadoBadge estado={estado} etiqueta={estado} />
                  </div>
                  {estado !== 'presentada' && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => cambiarEstado(obligacion, 'presentada')}
                        disabled={ocupada}
                        className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        <CheckCircle2 size={13} aria-hidden="true" />
                        {ocupada ? 'Guardando…' : 'Marcar presentada'}
                      </button>
                      {estado === 'pendiente' && (
                        <button
                          type="button"
                          onClick={() => cambiarEstado(obligacion, 'vencida')}
                          disabled={ocupada}
                          className="inline-flex min-h-9 items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
                        >
                          <AlertTriangle size={13} aria-hidden="true" />
                          Marcar vencida
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </FiscalSection>
    </div>
  );
};

export default FiscalCalendario;
