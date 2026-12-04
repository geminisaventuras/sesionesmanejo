// @build: 2026-12-04 | id: T-205-F18-UI | desc: Componentes visuales compartidos de la Oficina Virtual YVAN
import { AlertTriangle, Download, ShieldAlert } from 'lucide-react';

const TONES = {
  slate: 'bg-slate-100 text-slate-700',
  blue: 'bg-blue-100 text-blue-700',
  emerald: 'bg-emerald-100 text-emerald-700',
  amber: 'bg-amber-100 text-amber-800',
  rose: 'bg-rose-100 text-rose-700',
  indigo: 'bg-indigo-100 text-indigo-700',
};

export const FiscalCard = ({ children, className = '' }) => (
  <div className={`min-w-0 rounded-2xl border border-slate-100 bg-white shadow-sm ${className}`}>
    {children}
  </div>
);

export const FiscalSection = ({ title, subtitle, icon: Icon, action, children, className = '' }) => (
  <FiscalCard className={`p-4 ${className}`}>
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          {Icon && <Icon size={17} className="shrink-0 text-cyan-700" aria-hidden="true" />}
          <h2 className="truncate text-sm font-black text-slate-900">{title}</h2>
        </div>
        {subtitle && <p className="mt-0.5 text-[11px] text-slate-500">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
    {children}
  </FiscalCard>
);

export const FiscalBadge = ({ children, tone = 'slate' }) => (
  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wide ${TONES[tone] || TONES.slate}`}>
    {children}
  </span>
);

export const FiscalEmpty = ({ title = 'Sin datos', description = '' }) => (
  <div className="px-4 py-8 text-center">
    <p className="text-sm font-bold text-slate-600">{title}</p>
    {description && <p className="mt-1 text-xs text-slate-400">{description}</p>}
  </div>
);

export const FieldError = ({ id, children }) => {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-[11px] font-bold text-rose-600">
      {children}
    </p>
  );
};

export const FiscalError = ({ children }) => (
  <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5">
    <ShieldAlert size={16} className="mt-0.5 shrink-0 text-rose-600" aria-hidden="true" />
    <p className="min-w-0 text-xs font-bold text-rose-800">{children}</p>
  </div>
);

export const AvisoFiscal = () => (
  <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2.5">
    <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
    <p className="min-w-0 text-[11px] font-bold leading-relaxed text-amber-900">
      Oficina Virtual Fase 1. No calcula impuestos, precios, comisiones ni deudas.
      Las decisiones legales y las tasas quedan pendientes de validación con tu asesor.
    </p>
  </div>
);

export const CsvButton = ({ onClick, label = 'Exportar CSV' }) => (
  <button
    type="button"
    onClick={onClick}
    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
  >
    <Download size={14} aria-hidden="true" />
    {label}
  </button>
);

const ESTADO_TONO = {
  pendiente: 'amber',
  pendiente_validacion: 'amber',
  presentada: 'emerald',
  vencida: 'rose',
  activo: 'emerald',
  baja: 'rose',
  vigente: 'emerald',
  por_vencer: 'amber',
  en_plazo: 'emerald',
  vencido: 'rose',
  sin_datos: 'slate',
};

export const EstadoBadge = ({ estado, etiqueta }) => (
  <FiscalBadge tone={ESTADO_TONO[estado] || 'slate'}>{etiqueta || estado}</FiscalBadge>
);
