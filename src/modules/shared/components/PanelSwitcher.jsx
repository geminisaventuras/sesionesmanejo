// FT-060: conmutador de paneles para staff multirol (tutor, proveedor, movilidad).
// No otorga permisos: solo elige entre los roles que AuthProvider ya resolvió.
import { useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bike, Check, GraduationCap, Home, Layers, Truck } from 'lucide-react';
import { AppContext } from '../../../context/AppContextValue';
import { PANEL_META, panelesDisponibles, rutaPanel } from '../utils/rolesUsuario';

const ICONOS = {
  instructor: GraduationCap,
  proveedor: Truck,
  movilidad: Bike,
};

export default function PanelSwitcher({ className = '' }) {
  const { user, cambiarPanel } = useContext(AppContext);
  const navigate = useNavigate();
  const [abierto, setAbierto] = useState(false);
  const contenedorRef = useRef(null);

  const paneles = panelesDisponibles(user);
  const activo = user?.panelActivo;

  useEffect(() => {
    if (!abierto) return undefined;
    const cerrar = (evento) => {
      if (contenedorRef.current && !contenedorRef.current.contains(evento.target)) {
        setAbierto(false);
      }
    };
    const escapar = (evento) => {
      if (evento.key === 'Escape') setAbierto(false);
    };
    document.addEventListener('mousedown', cerrar);
    document.addEventListener('keydown', escapar);
    return () => {
      document.removeEventListener('mousedown', cerrar);
      document.removeEventListener('keydown', escapar);
    };
  }, [abierto]);

  if (paneles.length < 2) return null;

  const irAPanel = (panel) => {
    if (!paneles.includes(panel)) return;
    cambiarPanel?.(panel);
    setAbierto(false);
    navigate(rutaPanel(panel));
  };

  return (
    <div ref={contenedorRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setAbierto((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-label="Cambiar de panel"
        className="flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1.5 text-white transition-colors hover:bg-white/20"
      >
        <Layers size={18} className="text-gray-300" />
        <span className="hidden text-xs font-bold sm:inline">
          {PANEL_META[activo]?.short || 'Panel'}
        </span>
      </button>

      {abierto && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-52 rounded-2xl border border-gray-100 bg-white p-1.5 text-gray-900 shadow-2xl"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setAbierto(false);
              navigate('/hub');
            }}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-bold text-gray-700 hover:bg-gray-100"
          >
            <Home size={16} className="text-gray-500" />
            Ir al hub
          </button>
          <div className="my-1 h-px bg-gray-100" />
          {paneles.map((panel) => {
            const Icono = ICONOS[panel];
            const meta = PANEL_META[panel];
            const esActivo = panel === activo;
            return (
              <button
                key={panel}
                type="button"
                role="menuitem"
                aria-current={esActivo ? 'true' : undefined}
                onClick={() => irAPanel(panel)}
                className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-bold transition-colors ${
                  esActivo ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Icono size={16} className={esActivo ? 'text-blue-600' : 'text-gray-500'} />
                <span className="flex-1">{meta.label}</span>
                {esActivo && <Check size={14} className="text-blue-600" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
