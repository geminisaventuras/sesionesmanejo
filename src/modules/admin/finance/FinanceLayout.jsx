// @build: 2026-12-03 | id: FINANCE-LAYOUT | desc: Shell responsive con menú propio del módulo financiero y corte operativo
import { useCallback, useContext, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AppContext } from '../../../context/AppContextValue';
import AppShell from '../../shared/components/AppShell';
import DashboardHeader from '../../shared/components/DashboardHeader';
import DashboardFooter from '../../shared/components/DashboardFooter';
import { formatearMonto } from '../../shared/utils/currency';
import { getCorteFinanzas } from './financeUtils';
import { formatearFechaCorte } from './useFinanceCorte';
import {
  Activity, ArrowDownLeft, BarChart3, BookOpen, Calendar, Landmark,
  LayoutDashboard, List, Lock, Receipt, Settings, Users, Wallet
} from 'lucide-react';

const NAV = [
  { path: '/admin/finanzas/resumen', label: 'Resumen', icon: LayoutDashboard },
  { path: '/admin/finanzas/disponibilidad', label: 'Disponibilidad', icon: Lock },
  { path: '/admin/finanzas/ingresos', label: 'Ingresos', icon: ArrowDownLeft },
  { path: '/admin/finanzas/comisiones', label: 'Comisiones', icon: Users },
  { path: '/admin/finanzas/gastos', label: 'Gastos', icon: Receipt },
  { path: '/admin/finanzas/impuestos', label: 'Impuestos', icon: Landmark },
  { path: '/admin/finanzas/movimientos', label: 'Movimientos', icon: List },
  { path: '/admin/finanzas/reportes', label: 'Reportes', icon: BarChart3 },
  { path: '/admin/finanzas/configuracion', label: 'Configuración', icon: Settings }
];

const FinanceLayout = () => {
  const { logoutUser, notifications, config } = useContext(AppContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [verHistorico, setVerHistorico] = useState(false);

  const corte = useMemo(() => getCorteFinanzas(config), [config]);

  const financeCorte = useMemo(() => ({
    corte,
    verHistorico,
    setVerHistorico,
    desdeCorte: verHistorico ? null : corte.fecha
  }), [corte, verHistorico]);

  const footerTabs = useMemo(() => [
    { id: 'inicio', icon: Activity, label: 'Inicio', action: () => navigate('/dashboard') },
    { id: 'reservas', icon: BookOpen, label: 'Reservas', action: () => navigate('/admin/reservas') },
    { id: 'ocupacion', icon: Calendar, label: 'Ocupac.', action: () => navigate('/admin/ocupacion') },
    { id: 'finanzas', icon: Wallet, label: 'Finanzas', action: () => navigate('/admin/finanzas/resumen') },
    { id: 'config', icon: Settings, label: 'Config', action: () => navigate('/admin/config') }
  ], [navigate]);

  const handleLogout = useCallback(async () => {
    if (logoutUser) await logoutUser();
    navigate('/');
  }, [logoutUser, navigate]);

  const header = (
    <DashboardHeader
      title="Finanzas"
      onBack={() => navigate('/dashboard')}
      onLogout={handleLogout}
      notifications={notifications}
    />
  );

  const footer = (
    <DashboardFooter
      tabs={footerTabs}
      activeTab="finanzas"
      onTabChange={(id) => footerTabs.find((t) => t.id === id)?.action?.()}
    />
  );

  const itemClass = (activo) => (
    `flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap transition-colors ${
      activo ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20' : 'text-slate-600 hover:bg-slate-100'
    }`
  );

  return (
    <AppShell header={header} footer={footer} bgColor="bg-slate-50" maxWidth="max-w-6xl">
      <div className="p-3 md:p-5">
        <div className="mb-3 flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-2">
            <Calendar size={15} className="shrink-0 text-slate-400" aria-hidden="true" />
            {corte.activo ? (
              <p className="min-w-0 text-xs font-bold text-slate-600">
                Corte: <span className="text-slate-900">{formatearFechaCorte(corte.fecha)}</span>
                <span className="text-slate-400"> · </span>
                Saldo inicial <span className="tabular-nums text-slate-900">{formatearMonto(corte.saldoInicial, corte.moneda)}</span>
              </p>
            ) : (
              <p className="text-xs font-bold text-slate-500">Sin corte activo</p>
            )}
          </div>
          {corte.activo && (
            <div
              className="inline-flex w-full shrink-0 rounded-xl bg-slate-100 p-0.5 sm:w-auto"
              role="group"
              aria-label="Modo de visualización de Finanzas"
            >
              <button
                type="button"
                onClick={() => setVerHistorico(false)}
                aria-pressed={!verHistorico}
                className={`flex-1 rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors sm:flex-none ${
                  !verHistorico ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Operativo
              </button>
              <button
                type="button"
                onClick={() => setVerHistorico(true)}
                aria-pressed={verHistorico}
                className={`flex-1 rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors sm:flex-none ${
                  verHistorico ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Histórico completo
              </button>
            </div>
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 md:hidden">
          {NAV.map((item) => (
            <NavLink key={item.path} to={item.path} className={({ isActive }) => itemClass(isActive || location.pathname === item.path)}>
              <item.icon size={14} />
              {item.label}
            </NavLink>
          ))}
        </div>

        <div className="flex gap-5">
          <aside className="hidden md:block w-52 shrink-0">
            <div className="sticky top-3 space-y-1 rounded-2xl border border-slate-100 bg-white p-2 shadow-sm">
              {NAV.map((item) => (
                <NavLink key={item.path} to={item.path} className={({ isActive }) => itemClass(isActive)}>
                  <item.icon size={15} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          </aside>
          <main className="min-w-0 flex-1">
            <Outlet context={{ financeCorte }} />
          </main>
        </div>
      </div>
    </AppShell>
  );
};

export default FinanceLayout;
