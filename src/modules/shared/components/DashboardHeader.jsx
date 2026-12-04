// @build: 2026-06-22 | id: HEADER-FINAL-FIX | desc: Header con campana opcional y logout siempre visible si onLogout existe
import { useState, useCallback, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, User, LogOut, Bell, Home } from 'lucide-react';
import NotificationDropdown from './NotificationDropdown';
import PanelSwitcher from './PanelSwitcher';
import { AppContext } from '../../../context/AppContextValue';
import { PANEL_META, panelesDisponibles } from '../utils/rolesUsuario';

const ROLE_LABELS = {
  admin: 'Administrador',
  fiscal: 'Asesor fiscal',
  instructor: 'Instructor',
  proveedor: 'Proveedor',
  estudiante: 'Estudiante',
  movilidad: 'Movilidad',
};

const BUILD_ID = typeof __BUILD_ID__ === 'string' ? __BUILD_ID__ : '';

function TituloConVersion({ children, className = '' }) {
  return (
    <div className={`flex flex-col min-w-0 ${className}`}>
      <span className="text-sm font-bold text-white truncate">{children}</span>
      {BUILD_ID && <span className="text-[8px] leading-tight text-white/50 truncate">{BUILD_ID}</span>}
    </div>
  );
}

export default function DashboardHeader({ nombre, children, onBack, title, onLogout, notifications = [], showNotifications = true }) {
  const { user } = useContext(AppContext);
  const navigate = useNavigate();
  const [mostrarNotificaciones, setMostrarNotificaciones] = useState(false);

  const noLeidas = notifications.filter(n => !n.leida).length;
  const paneles = panelesDisponibles(user);
  const rolActivo = user?.panelActivo && paneles.includes(user.panelActivo) ? user.panelActivo : user?.role;
  const rol = rolActivo || 'estudiante';
  const etiquetaRol = PANEL_META[rol]?.label || ROLE_LABELS[rol] || 'Usuario';
  const nombreMostrar = nombre || user?.data?.nombre || etiquetaRol;

  const handleNotificationClick = useCallback(() => {
    setMostrarNotificaciones(prev => !prev);
  }, []);

  const handleLogoutClick = useCallback(() => {
    if (onLogout) onLogout();
  }, [onLogout]);

  return (
    <div className="bg-gradient-to-r from-gray-900 via-slate-800 to-gray-900 text-white px-4 py-2.5 flex items-center gap-3 relative shadow-lg rounded-b-2xl">
      <div className="absolute -top-4 -right-4 w-16 h-16 bg-blue-500/20 rounded-full blur-xl"></div>

      {children ? (
        children
      ) : (
        <>
          {/* Bloque izquierdo: volver + título o nombre */}
          {onBack && title ? (
            <div className="flex items-center gap-3 flex-1 relative z-10">
              <button onClick={onBack} className="p-2 bg-white/10 rounded-full">
                <ChevronLeft size={20} className="text-white" />
              </button>
              <TituloConVersion>{title}</TituloConVersion>
            </div>
          ) : (
            <div className="flex items-center gap-2 flex-1 relative z-10">
              {title ? (
                <TituloConVersion>{title}</TituloConVersion>
              ) : (
                <>
                  <User size={18} className="text-gray-400" />
                  <TituloConVersion>{nombreMostrar}</TituloConVersion>
                </>
              )}
            </div>
          )}

          {/* Bloque derecho: hub/conmutador (solo staff) + campana + logout */}
          <div className="flex items-center gap-2 relative z-10">
            {paneles.length === 1 && (
              <button
                type="button"
                onClick={() => navigate('/hub')}
                className="p-1.5 bg-white/10 rounded-full hover:bg-white/20 transition-colors"
                aria-label="Ir al hub"
              >
                <Home size={18} className="text-gray-300" />
              </button>
            )}
            {paneles.length > 1 && <PanelSwitcher />}
            {showNotifications && (
              <>
                <button
                  onClick={handleNotificationClick}
                  className="p-1.5 bg-white/10 rounded-full hover:bg-white/20 transition-colors relative"
                  aria-label={noLeidas > 0 ? `Notificaciones, ${noLeidas} sin leer` : 'Notificaciones'}
                  aria-expanded={mostrarNotificaciones}
                >
                  <Bell size={18} className="text-gray-300" />
                  {noLeidas > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                      {noLeidas > 9 ? '9+' : noLeidas}
                    </span>
                  )}
                </button>
                {mostrarNotificaciones && (
                  <NotificationDropdown
                    notifications={notifications}
                    onClose={() => setMostrarNotificaciones(false)}
                  />
                )}
              </>
            )}
            {onLogout && (
              <button onClick={handleLogoutClick} aria-label="Cerrar sesión" className="p-1.5 bg-white/10 rounded-full hover:bg-white/20 transition-colors">
                <LogOut size={18} className="text-gray-300" />
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}