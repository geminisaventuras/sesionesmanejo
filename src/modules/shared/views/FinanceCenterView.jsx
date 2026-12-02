// FT-100: centro financiero unificado para tutor y proveedor.
// Reutiliza los tabs existentes; no recalcula comisiones, deudas ni moneda.
// Admin y estudiante quedan fuera.
import { useContext } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Bike, GraduationCap, Truck, Wallet } from 'lucide-react';
import { AppContext } from '../../../context/AppContextValue';
import AppShell from '../components/AppShell';
import DashboardHeader from '../components/DashboardHeader';
import DashboardFooter from '../components/DashboardFooter';
import FinanzasTab from '../../instructor/components/FinanzasTab';
import ProveedorFinanzasTab from '../../proveedor/components/ProveedorFinanzasTab';
import { useReservasInstructor } from '../../instructor/hooks/useReservasInstructor';
import { useOcupacionProveedor } from '../../proveedor/hooks/useOcupacionProveedor';
import {
  PANEL_META,
  panelesDisponibles,
  puedeVerFinanzas,
  rutaInicioStaff,
  rutaPanel,
  tieneRol,
} from '../utils/rolesUsuario';

const ICONOS = {
  instructor: GraduationCap,
  proveedor: Truck,
  movilidad: Bike,
};

const ROLES_FINANZAS = ['instructor', 'proveedor'];

export default function FinanceCenterView() {
  const { user, cursos = [], config = {}, notifications = [], logoutUser, cambiarPanel } =
    useContext(AppContext);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const paneles = panelesDisponibles(user);
  const rolesFinanzas = ROLES_FINANZAS.filter((rol) => tieneRol(user, rol));

  // Hooks siempre en el mismo orden; los guards van después.
  const tutor = useReservasInstructor(tieneRol(user, 'instructor') ? user?.uid : null);
  const proveedor = useOcupacionProveedor(
    tieneRol(user, 'proveedor') ? user?.uid : null,
    { limite: 500 }
  );

  if (!user) return <Navigate to="/login" replace />;
  if (!puedeVerFinanzas(user)) return <Navigate to={rutaInicioStaff(user)} replace />;

  const solicitado = searchParams.get('rol');
  const rolActivo = rolesFinanzas.includes(solicitado) ? solicitado : rolesFinanzas[0];

  const handleLogout = async () => {
    if (logoutUser) await logoutUser();
    navigate('/');
  };

  const footerTabs = paneles.map((panel) => ({
    id: panel,
    icon: ICONOS[panel],
    label: PANEL_META[panel].short,
  }));

  return (
    <AppShell
      maxWidth="max-w-md lg:max-w-4xl"
      header={
        <DashboardHeader
          title="Finanzas"
          onBack={() => navigate('/hub')}
          onLogout={handleLogout}
          notifications={notifications}
        />
      }
      footer={
        footerTabs.length > 0 ? (
          <DashboardFooter
            tabs={footerTabs}
            activeTab={null}
            onTabChange={(panel) => {
              if (!paneles.includes(panel)) return;
              cambiarPanel?.(panel);
              navigate(rutaPanel(panel));
            }}
          />
        ) : null
      }
    >
      <div className="space-y-3 p-3 lg:p-5">
        <div className="rounded-2xl border border-gray-100 bg-white p-3">
          <div className="flex items-center gap-2">
            <span className="rounded-xl bg-slate-900 p-2 text-white">
              <Wallet size={18} />
            </span>
            <div>
              <h1 className="text-lg font-black text-gray-900">Tus finanzas</h1>
              <p className="text-[11px] text-gray-500">
                Cuentas separadas por rol. No se suman entre sí.
              </p>
            </div>
          </div>
        </div>

        {rolesFinanzas.length > 1 && (
          <div role="tablist" aria-label="Finanzas por rol" className="flex gap-1 rounded-xl bg-gray-100 p-1">
            {rolesFinanzas.map((rol) => (
              <button
                key={rol}
                type="button"
                role="tab"
                aria-selected={rolActivo === rol}
                onClick={() => setSearchParams({ rol }, { replace: true })}
                className={`flex-1 rounded-lg px-3 py-2 text-xs font-black transition-colors ${
                  rolActivo === rol ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
                }`}
              >
                {PANEL_META[rol].label}
              </button>
            ))}
          </div>
        )}

        {rolActivo === 'instructor' && (
          <FinanzasTab reservas={tutor.reservas} cursos={cursos} user={user} />
        )}
        {rolActivo === 'proveedor' && (
          <ProveedorFinanzasTab reservas={proveedor.reservas} user={user} config={config} />
        )}
      </div>
    </AppShell>
  );
}
