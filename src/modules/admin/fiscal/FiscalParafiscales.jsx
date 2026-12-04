// @build: 2026-12-04 | id: T-205-F18-UI | desc: Reporte de parafiscales sin cálculo ni liquidación (requiere nómina)
import { FiscalBadge, FiscalSection } from './components/FiscalUI';
import { PARAFISCALES_REPORTE } from './fiscalHelpers';
import { Info, Table2 } from 'lucide-react';

const COLUMNAS = ['Concepto', 'Base', 'Tasa', 'Umbral', 'Periodicidad'];

const FiscalParafiscales = () => (
  <div className="space-y-4">
    <FiscalSection
      title="Parafiscales · modo reporte"
      icon={Table2}
      subtitle="Solo estructura de reporte: no liquida, no calcula y no declara."
      action={<FiscalBadge tone="amber">Sin nómina</FiscalBadge>}
    >
      <div className="mb-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5">
        <Info size={16} className="mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
        <p className="text-[11px] font-bold leading-relaxed text-amber-900">
          Sin nómina confirmada no se calcula ni declara. Las tasas, umbrales y periodicidades quedan pendientes de validación.
        </p>
      </div>

      {/* Tabla en escritorio; tarjetas en móvil para no provocar scroll horizontal. */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-xs">
          <caption className="sr-only">Parafiscales en modo reporte, sin montos calculados</caption>
          <thead>
            <tr className="border-b border-slate-200 text-[10px] font-black uppercase tracking-wide text-slate-500">
              {COLUMNAS.map((columna) => (
                <th key={columna} scope="col" className="px-2 py-2">{columna}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PARAFISCALES_REPORTE.map((fila) => (
              <tr key={fila.id} className="border-b border-slate-100 last:border-0">
                <th scope="row" className="px-2 py-2.5 font-black text-slate-800">{fila.nombre}</th>
                <td className="px-2 py-2.5 text-slate-600">{fila.base}</td>
                <td className="px-2 py-2.5 text-slate-600">{fila.tasa}</td>
                <td className="px-2 py-2.5 text-slate-600">{fila.umbral}</td>
                <td className="px-2 py-2.5 text-slate-600">{fila.periodicidad}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-2 md:hidden">
        {PARAFISCALES_REPORTE.map((fila) => (
          <li key={fila.id} className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
            <p className="break-words text-xs font-black text-slate-800">{fila.nombre}</p>
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
              <div className="min-w-0">
                <dt className="text-[9px] font-black uppercase tracking-wide text-slate-400">Base</dt>
                <dd className="break-words text-[11px] text-slate-700">{fila.base}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[9px] font-black uppercase tracking-wide text-slate-400">Tasa</dt>
                <dd className="break-words text-[11px] text-slate-700">{fila.tasa}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[9px] font-black uppercase tracking-wide text-slate-400">Umbral</dt>
                <dd className="break-words text-[11px] text-slate-700">{fila.umbral}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[9px] font-black uppercase tracking-wide text-slate-400">Periodicidad</dt>
                <dd className="break-words text-[11px] text-slate-700">{fila.periodicidad}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </FiscalSection>
  </div>
);

export default FiscalParafiscales;
