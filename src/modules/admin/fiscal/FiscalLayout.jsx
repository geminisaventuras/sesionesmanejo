// @build: 2026-12-04 | id: T-205-F18-UI | desc: Shell responsive de la Oficina Virtual YVAN con control de acceso fiscal
import { useCallback, useContext } from 'react';
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { AppContext } from '../../../context/AppContextValue';
import AppShell from '../../shared/components/AppShell';
import DashboardHeader from '../../shared/components/DashboardHeader';
import DashboardFooter from '../../shared/components/DashboardFooter';
import { Spinner } from '../../../components/UI';
import { useToast } from '../../shared/components/ToastProvider';
import { useFiscalAccess } from './useFiscalAccess';
import { useFiscalData } from './useFiscalData';
import { AvisoFiscal } from './components/FiscalUI';
import {
  Activity, BookOpen, Bot, CalendarClock, ClipboardList, FileSearch, Landmark,
  LayoutDashboard, LogOut, ReceiptText, Settings, ShieldAlert, Table2, Wallet,
} from 'lucide-react';

const NAV = [
  { path: '/admin/fiscal', label: 'Resumen', icon: LayoutDashboard, end: true },
  { path: '/admin/fiscal/yvan', label: 'Yvan', icon: Bot },
  { path: '/admin/fiscal/perfil', label: 'Perfil fiscal', icon: Landmark },
  { path: '/admin/fiscal/tasas', label: 'Tasas', icon: CalendarClock },
  { path: '/admin/fiscal/calendario', label: 'Calendario', icon: ClipboardList },
  { path: '/admin/fiscal/facturacion', label: 'Facturación', icon: ReceiptText },
  { path: '/admin/fiscal/parafiscales', label: 'Parafiscales', icon: Table2 },
  { path: '/admin/fiscal/auditoria', label: 'Auditoría', icon: FileSearch },
];

const itemClass = (activo) => (
  `flex min-h-9 items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
    activo ? 'bg-cyan-700 text-white shadow-md shadow-cyan-700/20' : 'text-slate-600 hover:bg-slate-100'
  }`
);

const FiscalLayout = () => {
  const { logoutUser, notifications } = useContext(AppContext);
  const { showToast } = useToast();
  const navigate = useNavigate();
  const access = useFiscalAccess();

  const handleLogout = useCallback(async () => {
    if (logoutUser) await logoutUser();
    navigate('/');
  }, [logoutUser, navigate]);

  const esFiscal = access.rol === 'fiscal';

  const header = (
    <DashboardHeader
      title="Oficina Virtual YVAN"
      onBack={esFiscal ? undefined : () => navigate('/dashboard')}
      onLogout={handleLogout}
      notifications={notifications}
    />
  );

  const footerTabs = esFiscal
    ? [
        { id: 'oficina', icon: Landmark, label: 'Oficina', action: () => navigate('/admin/fiscal') },
        { id: 'salir', icon: LogOut, label: 'Salir', action: handleLogout },
      ]
    : [
        { id: 'inicio', icon: Activity, label: 'Inicio', action: () => navigate('/dashboard') },
        { id: 'reservas', icon: BookOpen, label: 'Reservas', action: () => navigate('/admin/reservas') },
        { id: 'finanzas', icon: Wallet, label: 'Finanzas', action: () => navigate('/admin/finanzas') },
        { id: 'config', icon: Settings, label: 'Config', action: () => navigate('/admin/config') },
      ];
  const footer = (
    <DashboardFooter
      tabs={footerTabs}
      activeTab={esFiscal ? 'oficina' : 'config'}
      onTabChange={(id) => footerTabs.find((tab) => tab.id === id)?.action?.()}
    />
  );

  if (!access.sinSesion && access.cargando) {
    return (
      <AppShell header={header} footer={footer} bgColor="bg-slate-50" maxWidth="max-w-6xl">
        <div className="flex min-h-[50vh] items-center justify-center p-4">
          <Spinner message="Verificando acceso fiscal..." />
        </div>
      </AppShell>
    );
  }

  if (access.sinSesion) return <Navigate to="/login" replace />;

  if (!access.permitido) {
    return (
      <AppShell header={header} footer={footer} bgColor="bg-slate-50" maxWidth="max-w-6xl">
        <div className="flex min-h-[60vh] items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-rose-50 text-rose-600">
              <ShieldAlert size={26} aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-lg font-black text-slate-900">Sin acceso</h1>
            <p className="mt-2 text-sm text-slate-600">
              {access.error || 'Necesitas el permiso fiscal o de administrador para abrir la Oficina Virtual.'}
            </p>
            <button
              type="button"
              onClick={() => {
                showToast('Acceso fiscal restringido.', 'error');
                navigate('/dashboard');
              }}
              className="mt-5 inline-flex min-h-10 items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-black focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
            >
              Volver al panel
            </button>
          </div>
        </div>
      </AppShell>
    );
  }

  return <FiscalShell access={access} header={header} footer={footer} />;
};

const FiscalShell = ({ access, header, footer }) => {
  const { perfil, tasas, obligaciones, auditoria, cargando, error, recargar } = useFiscalData(true);

  return (
    <AppShell header={header} footer={footer} bgColor="bg-slate-50" maxWidth="max-w-6xl">
      <div className="p-3 md:p-5">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-2">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cyan-100 text-cyan-800">
              <Landmark size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-black text-slate-900">Capa fiscal privada</p>
              <p className="truncate text-[11px] text-slate-500">
                Rol {access.rol === 'fiscal' ? 'fiscal' : 'administrador'} · solo DEV
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={recargar}
            className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 transition-colors hover:bg-slate-50 sm:w-auto"
          >
            Actualizar datos
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 md:hidden" role="navigation" aria-label="Secciones fiscales">
          {NAV.map((item) => (
            <NavLink key={item.path} to={item.path} end={item.end} className={({ isActive }) => itemClass(isActive)}>
              <item.icon size={14} aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="flex gap-5">
          <aside className="hidden w-52 shrink-0 md:block">
            <nav aria-label="Secciones fiscales" className="sticky top-3 space-y-1 rounded-2xl border border-slate-100 bg-white p-2 shadow-sm">
              {NAV.map((item) => (
                <NavLink key={item.path} to={item.path} end={item.end} className={({ isActive }) => itemClass(isActive)}>
                  <item.icon size={15} aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </aside>
          <main className="min-w-0 flex-1 space-y-4">
            <AvisoFiscal />
            <Outlet context={{ perfil, tasas, obligaciones, auditoria, cargando, error, recargar, rol: access.rol }} />
          </main>
        </div>
      </div>
    </AppShell>
  );
};

export default FiscalLayout;
