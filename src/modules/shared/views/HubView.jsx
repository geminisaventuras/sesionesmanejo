// FT-073 / FT-060: hub único para staff multirol (tutor, proveedor, movilidad).
// Admin y estudiante no entran aquí: conservan su flujo actual.
import { useContext } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Bike, ChevronRight, GraduationCap, Truck, Wallet } from 'lucide-react';
import { AppContext } from '../../../context/AppContextValue';
import AppShell from '../components/AppShell';
import DashboardHeader from '../components/DashboardHeader';
import DashboardFooter from '../components/DashboardFooter';
import RoleSummaryCard from '../components/hub/RoleSummaryCard';
import {
  PANEL_META,
  panelesDisponibles,
  puedeVerFinanzas,
  rutaInicioStaff,
  rutaPanel,
} from '../utils/rolesUsuario';

const ICONOS = {
  instructor: GraduationCap,
  proveedor: Truck,
  movilidad: Bike,
};

export default function HubView() {
  const { user, logoutUser, notifications = [], cambiarPanel } = useContext(AppContext);
  const navigate = useNavigate();

  if (!user) return <Navigate to="/login" replace />;

  const paneles = panelesDisponibles(user);
  if (paneles.length === 0) {
    return <Navigate to={rutaInicioStaff(user)} replace />;
  }

  const nombre = user?.data?.nombre || 'tu cuenta';
  const footerTabs = paneles.map((panel) => ({
    id: panel,
    icon: ICONOS[panel],
    label: PANEL_META[panel].short,
  }));

  const handleLogout = async () => {
    if (logoutUser) await logoutUser();
    navigate('/');
  };

  return (
    <AppShell
      maxWidth="max-w-md lg:max-w-4xl"
      header={
        <DashboardHeader
          nombre={user?.data?.nombre}
          onLogout={handleLogout}
          notifications={notifications}
        />
      }
      footer={
        <DashboardFooter
          tabs={footerTabs}
          activeTab={null}
          onTabChange={(panel) => {
            if (!paneles.includes(panel)) return;
            cambiarPanel?.(panel);
            navigate(rutaPanel(panel));
          }}
        />
      }
    >
      <div className="space-y-4 p-3 lg:p-5">
        <div>
          <p className="text-[11px] font-black uppercase tracking-widest text-blue-600">Tu espacio</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-gray-900">Hola, {nombre}</h1>
          <p className="mt-1 text-sm text-gray-500">
            Aquí tienes tus paneles y lo que tienes pendiente hoy.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {paneles.map((panel) => (
            <RoleSummaryCard key={panel} panel={panel} user={user} />
          ))}
        </div>

        {puedeVerFinanzas(user) && (
          <Link
            to="/finanzas"
            className="flex items-center justify-between gap-3 rounded-2xl bg-slate-900 px-4 py-4 text-white shadow-sm hover:bg-slate-800"
          >
            <div className="flex items-center gap-3">
              <span className="rounded-xl bg-white/10 p-2">
                <Wallet size={20} />
              </span>
              <div>
                <p className="text-sm font-black">Finanzas</p>
                <p className="text-[11px] text-slate-300">
                  Todo lo financiero de tus roles en un solo lugar.
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="shrink-0 text-slate-300" />
          </Link>
        )}
      </div>
    </AppShell>
  );
}
