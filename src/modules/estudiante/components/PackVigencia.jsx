// FT-098: etiquetas y avisos de vigencia de packs reutilizables.
// Un solo criterio visual para panel, inicio, historial y detalle.
import { AlertTriangle, Clock, PackageX } from 'lucide-react';
import { etiquetaVigenciaPack, formatearVencimientoCorto } from '../../shared/utils/packVigencia';

const TONO_BADGE = {
  rose: 'bg-rose-100 text-rose-700 border border-rose-200',
  amber: 'bg-amber-100 text-amber-800 border border-amber-200',
  emerald: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
  gray: 'bg-gray-100 text-gray-600 border border-gray-200'
};

const TONO_BANNER = {
  rose: 'bg-rose-50 border-rose-300 text-rose-800',
  amber: 'bg-amber-50 border-amber-300 text-amber-900',
  emerald: 'bg-emerald-50 border-emerald-300 text-emerald-800',
  gray: 'bg-gray-50 border-gray-200 text-gray-700'
};

const ICONO_BANNER = {
  rose: PackageX,
  amber: Clock,
  emerald: Clock,
  gray: Clock
};

const enlaceSoporte = (pack, detalle) => {
  const packNombre = pack?.packNombre || pack?.nombre || 'mi pack';
  const asunto = encodeURIComponent(`Soporte por vigencia del ${packNombre}`);
  const cuerpo = encodeURIComponent(
    `${detalle || 'Necesito ayuda con la vigencia de mi pack.'}\nPack: ${packNombre}`
  );
  return `mailto:soporte@motoapp.website?subject=${asunto}&body=${cuerpo}`;
};

export function PackVigenciaBadge({ pack, ahoraMs, className = '' }) {
  const etiqueta = etiquetaVigenciaPack(pack, ahoraMs);
  if (!etiqueta.texto) return null;
  return (
    <span
      className={`text-[11px] font-black uppercase px-2 py-0.5 rounded ${TONO_BADGE[etiqueta.tono] || TONO_BADGE.gray} ${className}`}
    >
      {etiqueta.texto}
    </span>
  );
}

// Solo renderiza para packs por vencer o vencidos: evita ruido en el panel.
export function PackVigenciaAviso({ pack, ahoraMs, className = '', mostrarVigente = false }) {
  const etiqueta = etiquetaVigenciaPack(pack, ahoraMs);
  if (!etiqueta.texto) return null;
  if (!mostrarVigente && etiqueta.estado === 'vigente') return null;

  const Icono = ICONO_BANNER[etiqueta.tono] || AlertTriangle;
  const fecha = formatearVencimientoCorto(pack);
  const detalle = etiqueta.estado === 'vencido'
    ? `El pack venció${fecha ? ` el ${fecha}` : ''}. Puedes solicitar una extensión o revisar tus sesiones con soporte.`
    : etiqueta.detalle;

  return (
    <div role="status" className={`rounded-xl border p-3 ${TONO_BANNER[etiqueta.tono] || TONO_BANNER.gray} ${className}`}>
      <div className="flex items-start gap-2">
        <Icono size={16} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-black uppercase tracking-wide">{etiqueta.texto}</p>
          {detalle && <p className="text-[11px] mt-0.5 opacity-90">{detalle}</p>}
          {(etiqueta.estado === 'vencido' || etiqueta.estado === 'por_vencer') && (
            <a
              href={enlaceSoporte(pack, detalle)}
              className="inline-flex items-center min-h-[44px] mt-2 rounded-lg bg-white/80 border border-current px-3 py-2 text-xs font-bold hover:bg-white"
            >
              Contactar soporte
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export default PackVigenciaAviso;
