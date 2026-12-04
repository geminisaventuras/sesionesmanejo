// @build: 2026-12-04 | id: T-205-F18-UI | desc: Tasas fiscales versionadas con fuente y vigencia (nunca se edita el valor)
import { useContext, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AppContext } from '../../../context/AppContextValue';
import { Spinner } from '../../../components/UI';
import { useToast } from '../../shared/components/ToastProvider';
import { formatearMonto, formatearNumero } from '../../shared/utils/currency';
import { obtenerFechaVenezuela } from '../../shared/utils/zonahoraria';
import { cerrarVigenciaTasa, crearTasaFiscal, mensajeErrorFiscal } from './FiscalService';
import {
  claveFecha,
  csvTasas,
  descargarCsv,
  formatearFechaCorta,
  IVA_SUGERIDO_INICIAL,
  MONEDAS_TASA,
  ordenarTasas,
  TIPOS_TASA,
  validarTasa,
} from './fiscalHelpers';
import { CsvButton, FieldError, FiscalEmpty, FiscalError, FiscalSection } from './components/FiscalUI';
import { Plus, Save } from 'lucide-react';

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

const valorTexto = (tasa) => (
  tasa?.moneda ? formatearMonto(tasa.valor, tasa.moneda) : formatearNumero(tasa?.valor)
);

const FiscalTasas = () => {
  const { tasas = [], cargando, error: errorCarga, recargar, rol } = useOutletContext();
  const { user, fbUser } = useContext(AppContext);
  const { showToast } = useToast();
  const uid = fbUser?.uid || user?.uid;
  const hoy = obtenerFechaVenezuela();

  const [form, setForm] = useState({
    tipo: '',
    valor: '',
    moneda: '',
    fuente: '',
    fechaVigencia: hoy,
    notas: '',
  });
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState(null);
  const [cerrandoId, setCerrandoId] = useState(null);
  const [cerrando, setCerrando] = useState(false);

  useEffect(() => {
    setForm((prev) => ({ ...prev, fechaVigencia: prev.fechaVigencia || hoy }));
  }, [hoy]);

  const lista = useMemo(() => ordenarTasas(tasas), [tasas]);

  const set = (campo, valor) => setForm((prev) => ({ ...prev, [campo]: valor }));

  const crear = async () => {
    const revision = validarTasa(form);
    setErrores(revision.errores);
    setErrorGuardado(null);
    if (!revision.ok) {
      showToast('Revisa los campos marcados.', 'error');
      return;
    }
    setGuardando(true);
    try {
      await crearTasaFiscal(form, { uid, rol });
      showToast('Nueva versión de tasa registrada.', 'success');
      setForm({ tipo: '', valor: '', moneda: '', fuente: '', fechaVigencia: hoy, notas: '' });
      await recargar();
    } catch (err) {
      setErrorGuardado(mensajeErrorFiscal(err));
    } finally {
      setGuardando(false);
    }
  };

  const cerrar = async (tasa) => {
    setCerrando(true);
    setErrorGuardado(null);
    try {
      await cerrarVigenciaTasa(tasa.id, { fechaFin: hoy, uid, rol });
      showToast('Vigencia cerrada. El historial se conserva.', 'success');
      setCerrandoId(null);
      await recargar();
    } catch (err) {
      setErrorGuardado(mensajeErrorFiscal(err));
    } finally {
      setCerrando(false);
    }
  };

  const exportar = () => {
    if (descargarCsv('fiscal-tasas.csv', csvTasas(lista))) {
      showToast('CSV de tasas descargado.', 'success');
    }
  };

  return (
    <div className="space-y-4">
      <FiscalSection
        title="Nueva versión de tasa"
        icon={Plus}
        subtitle="Cada cambio crea un documento nuevo; el valor anterior no se edita."
        action={<CsvButton onClick={exportar} label="CSV" />}
      >
        {errorGuardado && <div className="mb-3"><FiscalError>{errorGuardado}</FiscalError></div>}
        <div className="grid gap-x-3 sm:grid-cols-2">
          <Campo id="tasa-tipo" label="Tipo" error={errores.tipo}>
            <select
              id="tasa-tipo"
              className={inputClase(errores.tipo)}
              value={form.tipo}
              onChange={(e) => set('tipo', e.target.value)}
              aria-invalid={Boolean(errores.tipo)}
              aria-describedby={errores.tipo ? 'tasa-tipo-error' : undefined}
            >
              <option value="">Selecciona…</option>
              {TIPOS_TASA.map((tipo) => <option key={tipo} value={tipo}>{tipo}</option>)}
            </select>
          </Campo>
          <Campo id="tasa-valor" label="Valor" helper="Sin cálculos automáticos: solo se guarda el valor con su fuente." error={errores.valor}>
            <input
              id="tasa-valor"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              className={inputClase(errores.valor)}
              value={form.valor}
              onChange={(e) => set('valor', e.target.value)}
              aria-invalid={Boolean(errores.valor)}
              aria-describedby={errores.valor ? 'tasa-valor-error' : undefined}
            />
          </Campo>
          <Campo id="tasa-moneda" label="Moneda (opcional)" error={errores.moneda}>
            <select id="tasa-moneda" className={inputClase(errores.moneda)} value={form.moneda} onChange={(e) => set('moneda', e.target.value)}>
              {MONEDAS_TASA.map((moneda) => <option key={moneda || 'sin'} value={moneda}>{moneda || 'Sin moneda / porcentaje'}</option>)}
            </select>
          </Campo>
          <Campo id="tasa-fecha" label="Vigencia desde" error={errores.fechaVigencia}>
            <input
              id="tasa-fecha"
              type="date"
              className={inputClase(errores.fechaVigencia)}
              value={form.fechaVigencia}
              onChange={(e) => set('fechaVigencia', e.target.value)}
              aria-invalid={Boolean(errores.fechaVigencia)}
              aria-describedby={errores.fechaVigencia ? 'tasa-fecha-error' : undefined}
            />
          </Campo>
          <Campo id="tasa-fuente" label="Fuente" helper="Gaceta Oficial, SENIAT, BCV u otra fuente verificable." error={errores.fuente}>
            <input
              id="tasa-fuente"
              className={inputClase(errores.fuente)}
              value={form.fuente}
              onChange={(e) => set('fuente', e.target.value)}
              aria-invalid={Boolean(errores.fuente)}
              aria-describedby={errores.fuente ? 'tasa-fuente-error' : undefined}
            />
          </Campo>
          <div className="mb-3 flex min-w-0 items-end">
            <button
              type="button"
              onClick={() => { set('tipo', 'IVA'); set('valor', String(IVA_SUGERIDO_INICIAL)); }}
              className="min-h-10 w-full rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2 text-[11px] font-bold text-cyan-900 hover:bg-cyan-100"
            >
              Usar IVA {IVA_SUGERIDO_INICIAL} % (configurable)
            </button>
          </div>
          <Campo id="tasa-notas" label="Nota (opcional)" error={errores.notas}>
            <textarea
              id="tasa-notas"
              rows={2}
              className={inputClase(errores.notas)}
              value={form.notas}
              onChange={(e) => set('notas', e.target.value)}
              aria-invalid={Boolean(errores.notas)}
              aria-describedby={errores.notas ? 'tasa-notas-error' : undefined}
            />
          </Campo>
        </div>
        <button
          type="button"
          onClick={crear}
          disabled={guardando}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-cyan-700 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-cyan-800 disabled:opacity-60"
        >
          <Save size={16} aria-hidden="true" />
          {guardando ? 'Guardando...' : 'Guardar nueva versión'}
        </button>
      </FiscalSection>

      <FiscalSection title="Historial de tasas" subtitle="La vigencia se cierra, nunca se borra una versión.">
        {cargando ? (
          <div className="flex min-h-[160px] items-center justify-center"><Spinner message="Cargando tasas..." /></div>
        ) : errorCarga ? (
          <FiscalError>{errorCarga}</FiscalError>
        ) : lista.length === 0 ? (
          <FiscalEmpty title="Sin tasas registradas" description="Crea la primera versión con su fuente y fecha de vigencia." />
        ) : (
          <ul className="space-y-2">
            {lista.map((tasa) => (
              <li key={tasa.id} className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <div className="flex min-w-0 items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black text-slate-900">
                      {tasa.tipo} · <span className="tabular-nums">{valorTexto(tasa)}</span>
                    </p>
                    <p className="truncate text-[10px] text-slate-500">
                      Vigencia {formatearFechaCorta(tasa.fechaVigencia)}
                      {claveFecha(tasa.fechaFin) ? ` → ${formatearFechaCorta(tasa.fechaFin)}` : ''}
                    </p>
                    <p className="mt-1 break-words text-[10px] text-slate-500">Fuente: {tasa.fuente || '—'}</p>
                    {tasa.notas && <p className="mt-1 break-words text-[10px] text-slate-500">{tasa.notas}</p>}
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${tasa.vigente ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                    {tasa.vigente ? 'Vigente' : 'Cerrada'}
                  </span>
                </div>
                {tasa.vigente && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {cerrandoId === tasa.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => cerrar(tasa)}
                          disabled={cerrando}
                          className="min-h-9 rounded-xl bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                        >
                          {cerrando ? 'Cerrando…' : 'Confirmar cierre'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setCerrandoId(null)}
                          className="min-h-9 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600"
                        >
                          Cancelar
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setCerrandoId(tasa.id)}
                        className="min-h-9 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
                      >
                        Cerrar vigencia
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </FiscalSection>
    </div>
  );
};

export default FiscalTasas;
