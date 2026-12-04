// @build: 2026-12-04 | id: T-205-F18-UI | desc: Auditoría fiscal de solo lectura con filtros por entidad y fecha
import { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Spinner } from '../../../components/UI';
import { useToast } from '../../shared/components/ToastProvider';
import {
  claveFecha,
  csvAuditoria,
  descargarCsv,
  entidadesAuditoria,
  filtrarAuditoria,
} from './fiscalHelpers';
import { CsvButton, FiscalEmpty, FiscalError, FiscalSection } from './components/FiscalUI';
import { Lock } from 'lucide-react';

const aFechaHora = (valor) => {
  const fecha = valor?.toDate?.() || (valor instanceof Date ? valor : null);
  if (!fecha || Number.isNaN(fecha.getTime())) return claveFecha(valor) || 'Sin fecha';
  try {
    return fecha.toLocaleString('es-VE', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return claveFecha(valor) || 'Sin fecha';
  }
};

const FiscalAuditoria = () => {
  const { auditoria = [], cargando, error: errorCarga } = useOutletContext();
  const { showToast } = useToast();
  const [filtros, setFiltros] = useState({ entidad: '', desde: '', hasta: '' });

  const entidades = useMemo(() => entidadesAuditoria(auditoria), [auditoria]);
  const registros = useMemo(() => filtrarAuditoria(auditoria, filtros), [auditoria, filtros]);

  const exportar = () => {
    if (descargarCsv('fiscal-auditoria.csv', csvAuditoria(auditoria, filtros))) {
      showToast('CSV de auditoría descargado.', 'success');
    }
  };

  return (
    <FiscalSection
      title="Auditoría fiscal"
      icon={Lock}
      subtitle="Solo lectura y append-only. No incluye datos personales."
      action={<CsvButton onClick={exportar} label="CSV" />}
    >
      <div className="mb-3 grid gap-x-3 gap-y-2 sm:grid-cols-3">
        <div className="min-w-0">
          <label htmlFor="auditoria-entidad" className="mb-1 block text-[11px] font-bold text-slate-600">Entidad</label>
          <select
            id="auditoria-entidad"
            className="w-full rounded-xl border-2 border-gray-200 bg-gray-50 px-3 py-2 text-sm outline-none focus:border-cyan-600"
            value={filtros.entidad}
            onChange={(e) => setFiltros((prev) => ({ ...prev, entidad: e.target.value }))}
          >
            <option value="">Todas</option>
            {entidades.map((entidad) => <option key={entidad} value={entidad}>{entidad}</option>)}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor="auditoria-desde" className="mb-1 block text-[11px] font-bold text-slate-600">Desde</label>
          <input
            id="auditoria-desde"
            type="date"
            className="w-full rounded-xl border-2 border-gray-200 bg-gray-50 px-3 py-2 text-sm outline-none focus:border-cyan-600"
            value={filtros.desde}
            onChange={(e) => setFiltros((prev) => ({ ...prev, desde: e.target.value }))}
          />
        </div>
        <div className="min-w-0">
          <label htmlFor="auditoria-hasta" className="mb-1 block text-[11px] font-bold text-slate-600">Hasta</label>
          <input
            id="auditoria-hasta"
            type="date"
            className="w-full rounded-xl border-2 border-gray-200 bg-gray-50 px-3 py-2 text-sm outline-none focus:border-cyan-600"
            value={filtros.hasta}
            onChange={(e) => setFiltros((prev) => ({ ...prev, hasta: e.target.value }))}
          />
        </div>
      </div>

      {cargando ? (
        <div className="flex min-h-[160px] items-center justify-center"><Spinner message="Cargando auditoría..." /></div>
      ) : errorCarga ? (
        <FiscalError>{errorCarga}</FiscalError>
      ) : registros.length === 0 ? (
        <FiscalEmpty title="Sin registros de auditoría" description="Los cambios de perfil, tasas y obligaciones aparecerán aquí." />
      ) : (
        <ul className="space-y-2">
          {registros.map((registro) => (
            <li key={registro.id} className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <div className="flex min-w-0 items-start justify-between gap-2">
                <p className="min-w-0 truncate text-[11px] font-black text-slate-800">
                  {registro.entidad} · {registro.entidadId}
                </p>
                <span className="shrink-0 text-[10px] text-slate-500">{aFechaHora(registro.createdAt)}</span>
              </div>
              <p className="mt-1 break-words text-[11px] text-slate-600">
                <span className="font-bold text-slate-700">{registro.campo}</span>
                {' · '}
                {registro.valorAnterior === null || registro.valorAnterior === undefined ? '—' : String(registro.valorAnterior)}
                {' → '}
                {registro.valorNuevo === null || registro.valorNuevo === undefined ? '—' : String(registro.valorNuevo)}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                {registro.actorRol || 'rol'} · {registro.origen || 'origen no indicado'}
              </p>
            </li>
          ))}
        </ul>
      )}
    </FiscalSection>
  );
};

export default FiscalAuditoria;
