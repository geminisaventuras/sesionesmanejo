// @build: 2026-12-04 | id: T-205-F18-UI | desc: Facturación bloqueada hasta completar RIF, modelo y numeración
import { FiscalSection } from './components/FiscalUI';
import { Ban, FileText, Hash, ReceiptText, ShieldAlert } from 'lucide-react';

const MOTIVOS = [
  {
    id: 'rif',
    titulo: 'RIF y constancia digital',
    detalle: 'El RIF está pendiente de validación y aún no hay constancia digital cargada.',
    icon: ShieldAlert,
  },
  {
    id: 'modelo',
    titulo: 'Modelo de facturación y cobro sin decidir',
    detalle: 'Falta definir quién factura, quién cobra y cómo se emite la factura.',
    icon: FileText,
  },
  {
    id: 'serie',
    titulo: 'Serie y numeración sin configurar',
    detalle: 'No hay serie, numeración ni control de facturas configurado.',
    icon: Hash,
  },
];

const FiscalFacturacion = () => (
  <div className="space-y-4">
    <FiscalSection
      title="Facturación: pendiente de habilitación"
      icon={ReceiptText}
      subtitle="Esta sección queda bloqueada hasta completar los requisitos."
      action={
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-1 text-[9px] font-black uppercase tracking-wide text-slate-700">
          <Ban size={12} aria-hidden="true" />
          Bloqueado
        </span>
      }
    >
      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5">
        <ShieldAlert size={16} className="mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
        <p className="text-[11px] font-bold leading-relaxed text-amber-900">
          No hay botón de emisión de facturas. La oficina no emite ni simula facturas en Fase 1.
        </p>
      </div>

      <ul className="mt-3 space-y-2">
        {MOTIVOS.map((motivo) => {
          const Icon = motivo.icon;
          return (
            <li key={motivo.id} className="flex min-w-0 items-start gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5">
              <Icon size={16} className="mt-0.5 shrink-0 text-slate-500" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="break-words text-xs font-black text-slate-800">{motivo.titulo}</p>
                <p className="mt-0.5 break-words text-[10px] text-slate-500">{motivo.detalle}</p>
              </div>
              <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-black uppercase text-amber-800">
                Pendiente
              </span>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600">
        Se habilita cuando el RIF, la constancia, el modelo de cobro y la numeración estén confirmados por el asesor.
      </p>
    </FiscalSection>
  </div>
);

export default FiscalFacturacion;
